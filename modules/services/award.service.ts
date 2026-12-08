import mongoose from 'mongoose';
import { AwardCategory, IAwardCategory } from '../../model/AwardCategory.model';
import { AppError } from '../../utils/AppError';
import { escapeRegex } from '../../utils/sanitize';

export interface ListAwardsParams {
  search?: string;
  active?: 'true' | 'false' | 'all';
  badge?: string;
  page?: number;
  limit?: number;
}

export interface CreateAwardInput {
  title: string;
  badgeLabel?: string;
  description: string;
  eligibilityCriteria: string;
  accentColor?: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface UpdateAwardInput {
  title?: string;
  badgeLabel?: string;
  description?: string;
  eligibilityCriteria?: string;
  accentColor?: string;
  displayOrder?: number;
  isActive?: boolean;
}

export const listAwards = async (params: ListAwardsParams) => {
  const page = Math.max(1, params.page || 1);
  const limit = Math.min(100, Math.max(1, params.limit || 20));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};

  if (params.active === 'true') {
    filter.isActive = true;
  } else if (params.active === 'false') {
    filter.isActive = false;
  } else if (!params.active) {
    // Public listing defaults to active awards unless 'all' or 'false' is requested
    filter.isActive = true;
  }

  if (params.badge && params.badge !== 'all') {
    filter.badgeLabel = new RegExp(`^${escapeRegex(params.badge)}$`, 'i');
  }

  if (params.search && params.search.trim().length > 0) {
    const regex = new RegExp(escapeRegex(params.search.trim()), 'i');
    filter.$or = [
      { title: regex },
      { description: regex },
      { eligibilityCriteria: regex },
      { badgeLabel: regex },
    ];
  }

  const [awards, total, badgeLabels] = await Promise.all([
    AwardCategory.find(filter)
      .sort({ displayOrder: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AwardCategory.countDocuments(filter),
    AwardCategory.distinct('badgeLabel'),
  ]);

  return {
    awards,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      badges: badgeLabels,
    },
  };
};

export const createAward = async (
  input: CreateAwardInput,
  adminId: string
): Promise<IAwardCategory> => {
  const existing = await AwardCategory.findOne({
    title: new RegExp(`^${escapeRegex(input.title.trim())}$`, 'i'),
  });
  if (existing) {
    throw new AppError(
      'An award category with this title already exists.',
      409,
      'DUPLICATE_AWARD_TITLE'
    );
  }

  const award = await AwardCategory.create({
    ...input,
    createdBy: new mongoose.Types.ObjectId(adminId),
  });

  return award;
};

export const updateAward = async (
  awardId: string,
  input: UpdateAwardInput
): Promise<IAwardCategory> => {
  if (!mongoose.Types.ObjectId.isValid(awardId)) {
    throw new AppError('Invalid award category ID.', 400, 'INVALID_AWARD_ID');
  }

  const award = await AwardCategory.findById(awardId);
  if (!award) {
    throw new AppError('Award category not found.', 404, 'AWARD_NOT_FOUND');
  }

  if (input.title && input.title.trim().toLowerCase() !== award.title.toLowerCase()) {
    const conflict = await AwardCategory.findOne({
      _id: { $ne: award._id },
      title: new RegExp(`^${escapeRegex(input.title.trim())}$`, 'i'),
    });
    if (conflict) {
      throw new AppError(
        'Another award category with this title already exists.',
        409,
        'DUPLICATE_AWARD_TITLE'
      );
    }
  }

  Object.assign(award, input);
  await award.save();
  return award;
};

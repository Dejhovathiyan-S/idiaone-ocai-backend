import mongoose from 'mongoose';
import { AwardCategory } from '../../model/AwardCategory.model';
import { getNextSequence } from '../../model/Counter.model';
import {
  AgeGroupType,
  IGuardianInfo,
  INomination,
  NominateForType,
  Nomination,
} from '../../model/Nomination.model';
import { AppError } from '../../utils/AppError';

export const MAX_CATEGORIES_PER_USER = 2;

export interface CreateNominationInput {
  nominateFor: NominateForType;
  nomineeName: string;
  awardCategory: string;
  ageGroup: AgeGroupType;
  mobile: string;
  email: string;
  socialMediaUrl: string;
  biography: string;
  nomineeImage?: string;
  guardianInfo?: IGuardianInfo;
}

const normalizeName = (name: string): string =>
  name.trim().toLowerCase().replace(/\s+/g, ' ');

export const generateNominationId = async (): Promise<string> => {
  const seq = await getNextSequence('ocai_2026_nomination');
  return `OCAI-2026-${String(seq).padStart(6, '0')}`;
};

export const createNomination = async (
  userId: string,
  input: CreateNominationInput
): Promise<{ nomination: INomination; slots: { used: number; max: number; remaining: number } }> => {
  // 1. Validate award category ID and active state
  if (!mongoose.Types.ObjectId.isValid(input.awardCategory)) {
    throw new AppError('Invalid award category identifier.', 400, 'INVALID_AWARD_ID');
  }

  const category = await AwardCategory.findById(input.awardCategory);
  if (!category) {
    throw new AppError('Selected award category does not exist.', 404, 'AWARD_NOT_FOUND');
  }
  if (!category.isActive) {
    throw new AppError(
      'Nominations are currently closed for the selected award category.',
      400,
      'AWARD_INACTIVE'
    );
  }

  // 2. Enforce Minor Guardian Validation (ageGroup === '8-17')
  let sanitizedGuardianInfo: IGuardianInfo | undefined;
  if (input.ageGroup === '8-17') {
    const g = input.guardianInfo;
    if (
      !g ||
      !g.name?.trim() ||
      !g.relationship?.trim() ||
      !g.mobile?.trim() ||
      !g.email?.trim()
    ) {
      throw new AppError(
        'Parent or legal guardian information (name, relationship, mobile, email) is strictly required for nominees aged 8-17.',
        400,
        'GUARDIAN_INFO_REQUIRED'
      );
    }
    sanitizedGuardianInfo = {
      name: g.name.trim(),
      relationship: g.relationship.trim(),
      mobile: g.mobile.trim(),
      email: g.email.trim().toLowerCase(),
    };
  }

  // 3. Enforce Duplicate Prevention & Maximum 2 Distinct Categories Rule
  const userNominations = await Nomination.find({ submittedBy: userId }).select('awardCategory');
  const existingCategoryIds = new Set(
    userNominations.map((nom) => nom.awardCategory.toString())
  );

  if (existingCategoryIds.has(category._id.toString())) {
    throw new AppError(
      `You have already submitted a nomination in the "${category.title}" category.`,
      409,
      'DUPLICATE_NOMINATION_CATEGORY'
    );
  }

  if (existingCategoryIds.size >= MAX_CATEGORIES_PER_USER) {
    throw new AppError(
      `Maximum nomination limit reached. A registered user can nominate in at most ${MAX_CATEGORIES_PER_USER} distinct award categories.`,
      400,
      'MAX_CATEGORIES_EXCEEDED',
      {
        maxCategories: MAX_CATEGORIES_PER_USER,
        usedCategories: existingCategoryIds.size,
      }
    );
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedName = normalizeName(input.nomineeName);

  const duplicateNominee = await Nomination.findOne({
    awardCategory: category._id,
    $or: [{ email: normalizedEmail }, { nomineeNameNormalized: normalizedName }],
  });

  if (duplicateNominee) {
    const reason =
      duplicateNominee.email === normalizedEmail
        ? 'A nominee with this email address has already been nominated in this category.'
        : 'A nominee with this name has already been nominated in this category.';
    throw new AppError(reason, 409, 'DUPLICATE_NOMINEE');
  }

  // 4. Generate collision-free unique Nomination ID
  const nominationId = await generateNominationId();

  // 5. Persist nomination
  const nomination = await Nomination.create({
    nominationId,
    submittedBy: new mongoose.Types.ObjectId(userId),
    nominateFor: input.nominateFor,
    nomineeName: input.nomineeName.trim(),
    nomineeNameNormalized: normalizedName,
    awardCategory: category._id,
    ageGroup: input.ageGroup,
    mobile: input.mobile.trim(),
    email: normalizedEmail,
    socialMediaUrl: input.socialMediaUrl.trim(),
    biography: input.biography.trim(),
    nomineeImage: (input.nomineeImage || '').trim(),
    ...(sanitizedGuardianInfo ? { guardianInfo: sanitizedGuardianInfo } : {}),
    status: 'Pending',
    auditTrail: [
      {
        status: 'Pending',
        changedBy: new mongoose.Types.ObjectId(userId),
        remarks: 'Nomination submitted and queued for jury review.',
        timestamp: new Date(),
      },
    ],
  });

  await nomination.populate('awardCategory', 'title slug badgeLabel accentColor isActive');

  const used = existingCategoryIds.size + 1;
  return {
    nomination,
    slots: {
      used,
      max: MAX_CATEGORIES_PER_USER,
      remaining: Math.max(0, MAX_CATEGORIES_PER_USER - used),
    },
  };
};

export const getMyNominations = async (userId: string) => {
  const nominations = await Nomination.find({ submittedBy: userId })
    .populate('awardCategory', 'title slug badgeLabel accentColor isActive')
    .sort({ createdAt: -1 });

  const distinctCategories = new Set(
    nominations.map((n) => {
      const cat = n.awardCategory as unknown as { _id?: mongoose.Types.ObjectId } | mongoose.Types.ObjectId;
      return typeof cat === 'object' && cat !== null && '_id' in cat && cat._id
        ? cat._id.toString()
        : cat.toString();
    })
  );

  const used = distinctCategories.size;

  return {
    nominations,
    slots: {
      used,
      max: MAX_CATEGORIES_PER_USER,
      remaining: Math.max(0, MAX_CATEGORIES_PER_USER - used),
    },
  };
};

/**
 * Public credential verification — strictly excludes PII (email, mobile, guardianInfo, adminRemarks).
 */
export const verifyNominationPublic = async (nominationId: string) => {
  const normalizedId = nominationId.trim().toUpperCase();
  const nomination = await Nomination.findOne({ nominationId: normalizedId })
    .select('nominationId nomineeName nomineeImage awardCategory ageGroup status createdAt')
    .populate('awardCategory', 'title badgeLabel accentColor')
    .lean();

  if (!nomination) {
    throw new AppError(
      `No OCAI 2026 nomination found with ID "${normalizedId}".`,
      404,
      'NOMINATION_NOT_FOUND'
    );
  }

  const category = nomination.awardCategory as unknown as {
    title?: string;
    badgeLabel?: string;
    accentColor?: string;
  } | null;

  return {
    nominationId: nomination.nominationId,
    nomineeName: nomination.nomineeName,
    nomineeImage: nomination.nomineeImage || '',
    awardTitle: category?.title || 'OCAI 2026 Category',
    badgeLabel: category?.badgeLabel || 'Honors',
    accentColor: category?.accentColor || '#E8A317',
    ageGroup: nomination.ageGroup,
    status: nomination.status,
    submittedAt: nomination.createdAt,
  };
};

const formatRelativeTime = (date: Date): string => {
  const diffSec = Math.max(1, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
};

/**
 * Public anonymized live pulse ticker (10 most recent activities, zero personal PII).
 */
export const getNominationPulse = async () => {
  const recent = await Nomination.find()
    .select('awardCategory ageGroup status createdAt')
    .populate('awardCategory', 'title badgeLabel')
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  return recent.map((item) => {
    const category = item.awardCategory as unknown as {
      title?: string;
      badgeLabel?: string;
    } | null;
    return {
      categoryTitle: category?.title || 'OCAI 2026 Award',
      badgeLabel: category?.badgeLabel || 'Nomination',
      ageGroup: item.ageGroup,
      status: item.status,
      relativeTime: formatRelativeTime(new Date(item.createdAt)),
      timestamp: item.createdAt,
    };
  });
};

import mongoose from 'mongoose';
import { AwardCategory } from '../../model/AwardCategory.model';
import { AgeGroupType, Nomination, NominationStatus } from '../../model/Nomination.model';
import { User } from '../../model/User.model';
import { AppError } from '../../utils/AppError';
import { escapeRegex } from '../../utils/sanitize';

export interface AdminNominationsFilter {
  search?: string;
  status?: NominationStatus | 'all';
  awardCategory?: string;
  ageGroup?: AgeGroupType | 'all';
  page?: number;
  limit?: number;
}

export interface AdminUsersFilter {
  search?: string;
  role?: 'user' | 'admin' | 'jury' | 'all';
  page?: number;
  limit?: number;
}

export const getDashboardStats = async () => {
  const [
    totalUsers,
    totalNominations,
    pendingNominations,
    acceptedNominations,
    rejectedNominations,
    totalAwards,
    activeAwards,
    byCategory,
    byAgeGroup,
    recentNominations,
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    Nomination.countDocuments(),
    Nomination.countDocuments({ status: 'Pending' }),
    Nomination.countDocuments({ status: 'Accepted' }),
    Nomination.countDocuments({ status: 'Rejected' }),
    AwardCategory.countDocuments(),
    AwardCategory.countDocuments({ isActive: true }),
    Nomination.aggregate([
      {
        $group: {
          _id: '$awardCategory',
          count: { $sum: 1 },
          accepted: {
            $sum: { $cond: [{ $eq: ['$status', 'Accepted'] }, 1, 0] },
          },
          pending: {
            $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'awardcategories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: '$category' },
      {
        $project: {
          _id: 0,
          categoryId: '$_id',
          title: '$category.title',
          badgeLabel: '$category.badgeLabel',
          accentColor: '$category.accentColor',
          count: 1,
          accepted: 1,
          pending: 1,
        },
      },
      { $sort: { count: -1 } },
    ]),
    Nomination.aggregate([
      {
        $group: {
          _id: '$ageGroup',
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          ageGroup: '$_id',
          count: 1,
        },
      },
      { $sort: { ageGroup: 1 } },
    ]),
    Nomination.find()
      .populate('awardCategory', 'title badgeLabel')
      .populate('submittedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  return {
    kpis: {
      totalUsers,
      totalNominations,
      pendingNominations,
      acceptedNominations,
      rejectedNominations,
      totalAwards,
      activeAwards,
    },
    breakdown: {
      byCategory,
      byAgeGroup,
    },
    recentNominations,
  };
};

const buildNominationFilter = (params: AdminNominationsFilter): Record<string, unknown> => {
  const filter: Record<string, unknown> = {};

  if (params.status && params.status !== 'all') {
    filter.status = params.status;
  }

  if (params.ageGroup && params.ageGroup !== 'all') {
    filter.ageGroup = params.ageGroup;
  }

  if (params.awardCategory && params.awardCategory !== 'all') {
    if (!mongoose.Types.ObjectId.isValid(params.awardCategory)) {
      throw new AppError('Invalid award category filter.', 400, 'INVALID_AWARD_ID');
    }
    filter.awardCategory = new mongoose.Types.ObjectId(params.awardCategory);
  }

  if (params.search && params.search.trim().length > 0) {
    const regex = new RegExp(escapeRegex(params.search.trim()), 'i');
    filter.$or = [
      { nominationId: regex },
      { nomineeName: regex },
      { email: regex },
      { mobile: regex },
    ];
  }

  return filter;
};

export const listAllNominations = async (params: AdminNominationsFilter) => {
  const page = Math.max(1, params.page || 1);
  const limit = Math.min(100, Math.max(1, params.limit || 10));
  const skip = (page - 1) * limit;

  const filter = buildNominationFilter(params);

  const [nominations, total] = await Promise.all([
    Nomination.find(filter)
      .populate('awardCategory', 'title slug badgeLabel accentColor isActive')
      .populate('submittedBy', 'name email mobile organization')
      .populate('reviewedBy', 'name email role')
      .populate('auditTrail.changedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Nomination.countDocuments(filter),
  ]);

  return {
    nominations,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export interface JuryScoreInput {
  innovation: number;
  impact: number;
  clarity: number;
}

export const updateNominationStatus = async (
  nominationIdOrObjectId: string,
  status: NominationStatus,
  adminRemarks: string,
  reviewerId: string,
  juryScore?: JuryScoreInput
) => {
  const query = mongoose.Types.ObjectId.isValid(nominationIdOrObjectId)
    ? { _id: nominationIdOrObjectId }
    : { nominationId: nominationIdOrObjectId };

  const nomination = await Nomination.findOne(query);
  if (!nomination) {
    throw new AppError('Nomination record not found.', 404, 'NOMINATION_NOT_FOUND');
  }

  nomination.status = status;
  nomination.adminRemarks = adminRemarks.trim();
  nomination.reviewedBy = new mongoose.Types.ObjectId(reviewerId);
  nomination.reviewedAt = new Date();

  if (juryScore) {
    const composite = Number(
      ((juryScore.innovation + juryScore.impact + juryScore.clarity) / 3).toFixed(2)
    );
    nomination.juryScore = {
      innovation: juryScore.innovation,
      impact: juryScore.impact,
      clarity: juryScore.clarity,
      composite,
    };
  }

  nomination.auditTrail = nomination.auditTrail || [];
  nomination.auditTrail.push({
    status,
    changedBy: new mongoose.Types.ObjectId(reviewerId),
    remarks: adminRemarks.trim(),
    timestamp: new Date(),
  });

  await nomination.save();
  await nomination.populate([
    { path: 'awardCategory', select: 'title slug badgeLabel accentColor isActive' },
    { path: 'submittedBy', select: 'name email mobile organization' },
    { path: 'reviewedBy', select: 'name email role' },
    { path: 'auditTrail.changedBy', select: 'name email role' },
  ]);

  return nomination;
};

const csvCell = (value: unknown): string => {
  let str = value === null || value === undefined ? '' : String(value);
  // Neutralize CSV formula injection (Excel/Sheets)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
};

export const exportNominationsCsv = async (params: AdminNominationsFilter): Promise<string> => {
  const filter = buildNominationFilter(params);
  const nominations = await Nomination.find(filter)
    .populate('awardCategory', 'title badgeLabel')
    .populate('submittedBy', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  const headers = [
    'Nomination ID',
    'Status',
    'Award Category',
    'Track',
    'Nominee Name',
    'Age Group',
    'Nominee Email',
    'Nominee Mobile',
    'Social Media URL',
    'Guardian Name',
    'Guardian Email',
    'Jury Composite Score',
    'Admin Remarks',
    'Submitted At',
  ];

  const rows = nominations.map((nom) => {
    const cat = nom.awardCategory as unknown as { title?: string } | null;
    return [
      nom.nominationId,
      nom.status,
      cat?.title || '',
      nom.nominateFor,
      nom.nomineeName,
      nom.ageGroup,
      nom.email,
      nom.mobile,
      nom.socialMediaUrl,
      nom.guardianInfo?.name || '',
      nom.guardianInfo?.email || '',
      nom.juryScore?.composite ?? '',
      nom.adminRemarks || '',
      new Date(nom.createdAt).toISOString(),
    ]
      .map(csvCell)
      .join(',');
  });

  return [headers.map(csvCell).join(','), ...rows].join('\n');
};

export const listAllUsers = async (params: AdminUsersFilter) => {
  const page = Math.max(1, params.page || 1);
  const limit = Math.min(100, Math.max(1, params.limit || 10));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};
  if (params.role && params.role !== 'all') {
    filter.role = params.role;
  }

  if (params.search && params.search.trim().length > 0) {
    const regex = new RegExp(escapeRegex(params.search.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { mobile: regex }, { organization: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);
  const nominationCounts = await Nomination.aggregate([
    { $match: { submittedBy: { $in: userIds } } },
    {
      $group: {
        _id: '$submittedBy',
        total: { $sum: 1 },
        accepted: { $sum: { $cond: [{ $eq: ['$status', 'Accepted'] }, 1, 0] } },
        pending: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] } },
        rejected: { $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] } },
      },
    },
  ]);

  const countMap = new Map(nominationCounts.map((c) => [c._id.toString(), c]));

  const enrichedUsers = users.map((u) => {
    const stats = countMap.get(u._id.toString()) || {
      total: 0,
      accepted: 0,
      pending: 0,
      rejected: 0,
    };
    return {
      _id: u._id,
      name: u.name,
      email: u.email,
      mobile: u.mobile,
      organization: u.organization || '',
      role: u.role,
      createdAt: u.createdAt,
      nominationStats: {
        total: stats.total,
        accepted: stats.accepted,
        pending: stats.pending,
        rejected: stats.rejected,
      },
    };
  });

  return {
    users: enrichedUsers,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getUserWithNominations = async (userId: string) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new AppError('Invalid user ID.', 400, 'INVALID_USER_ID');
  }

  const user = await User.findById(userId).lean();
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  const nominations = await Nomination.find({ submittedBy: user._id })
    .populate('awardCategory', 'title slug badgeLabel accentColor isActive')
    .sort({ createdAt: -1 });

  return {
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      organization: user.organization || '',
      role: user.role,
      createdAt: user.createdAt,
    },
    nominations,
  };
};

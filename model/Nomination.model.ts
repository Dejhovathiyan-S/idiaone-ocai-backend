import mongoose, { Document, Schema } from 'mongoose';

export type NominateForType = 'Self' | 'Someone';
export type AgeGroupType = '8-17' | '18-25' | '26-40' | '41+';
export type NominationStatus = 'Pending' | 'Accepted' | 'Rejected';

export interface IGuardianInfo {
  name: string;
  relationship: string;
  mobile: string;
  email: string;
}

export interface IJuryScore {
  innovation: number;
  impact: number;
  clarity: number;
  composite: number;
}

export interface IAuditTrailEntry {
  status: NominationStatus;
  changedBy: mongoose.Types.ObjectId;
  remarks?: string;
  timestamp: Date;
}

export interface INomination extends Document {
  _id: mongoose.Types.ObjectId;
  nominationId: string;
  submittedBy: mongoose.Types.ObjectId;
  nominateFor: NominateForType;
  nomineeName: string;
  nomineeNameNormalized: string;
  awardCategory: mongoose.Types.ObjectId;
  ageGroup: AgeGroupType;
  mobile: string;
  email: string;
  socialMediaUrl: string;
  biography: string;
  nomineeImage?: string;
  guardianInfo?: IGuardianInfo;
  status: NominationStatus;
  adminRemarks: string;
  juryScore?: IJuryScore;
  auditTrail: IAuditTrailEntry[];
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const guardianInfoSchema = new Schema<IGuardianInfo>(
  {
    name: {
      type: String,
      required: [true, 'Guardian name is required for minor nominees'],
      trim: true,
    },
    relationship: {
      type: String,
      required: [true, 'Guardian relationship is required for minor nominees'],
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, 'Guardian contact number is required for minor nominees'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Guardian email is required for minor nominees'],
      lowercase: true,
      trim: true,
    },
  },
  { _id: false }
);

const juryScoreSchema = new Schema<IJuryScore>(
  {
    innovation: { type: Number, min: 1, max: 10, required: true },
    impact: { type: Number, min: 1, max: 10, required: true },
    clarity: { type: Number, min: 1, max: 10, required: true },
    composite: { type: Number, min: 1, max: 10, required: true },
  },
  { _id: false }
);

const auditTrailSchema = new Schema<IAuditTrailEntry>(
  {
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected'],
      required: true,
    },
    changedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const nominationSchema = new Schema<INomination>(
  {
    nominationId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    submittedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    nominateFor: {
      type: String,
      enum: ['Self', 'Someone'],
      required: true,
    },
    nomineeName: {
      type: String,
      required: [true, 'Nominee name is required'],
      trim: true,
      minlength: [2, 'Nominee name must be at least 2 characters'],
      maxlength: [120, 'Nominee name cannot exceed 120 characters'],
    },
    nomineeNameNormalized: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    awardCategory: {
      type: Schema.Types.ObjectId,
      ref: 'AwardCategory',
      required: [true, 'Award category is required'],
      index: true,
    },
    ageGroup: {
      type: String,
      enum: ['8-17', '18-25', '26-40', '41+'],
      required: [true, 'Age group is required'],
      index: true,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Nominee email is required'],
      lowercase: true,
      trim: true,
    },
    socialMediaUrl: {
      type: String,
      required: [true, 'Social media profile URL is required'],
      trim: true,
    },
    biography: {
      type: String,
      required: [true, 'Introduction or short biography is required'],
      trim: true,
      minlength: [30, 'Biography must be at least 30 characters'],
      maxlength: [2500, 'Biography cannot exceed 2500 characters'],
    },
    nomineeImage: {
      type: String,
      trim: true,
      maxlength: [1_500_000, 'Nominee portrait image payload is too large'],
      default: '',
    },
    guardianInfo: {
      type: guardianInfoSchema,
      required: false,
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected'],
      default: 'Pending',
      index: true,
    },
    adminRemarks: {
      type: String,
      trim: true,
      maxlength: [1000, 'Admin remarks cannot exceed 1000 characters'],
      default: '',
    },
    juryScore: {
      type: juryScoreSchema,
      required: false,
    },
    auditTrail: {
      type: [auditTrailSchema],
      default: [],
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.__v;
        delete ret.nomineeNameNormalized;
        return ret;
      },
    },
  }
);

nominationSchema.pre('validate', function (next) {
  if (this.nomineeName) {
    this.nomineeNameNormalized = this.nomineeName.trim().toLowerCase().replace(/\s+/g, ' ');
  }
  if (this.ageGroup === '8-17' && !this.guardianInfo) {
    this.invalidate(
      'guardianInfo',
      'Parent or legal guardian information is required when age group is 8-17.'
    );
  }
  next();
});

// Compound indexes enforcing duplicate prevention at database level
nominationSchema.index({ submittedBy: 1, awardCategory: 1 }, { unique: true });
nominationSchema.index({ awardCategory: 1, email: 1 }, { unique: true });
nominationSchema.index({ awardCategory: 1, nomineeNameNormalized: 1 }, { unique: true });
nominationSchema.index({ status: 1, createdAt: -1 });

export const Nomination = mongoose.model<INomination>('Nomination', nominationSchema);

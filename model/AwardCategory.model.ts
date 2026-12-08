import mongoose, { Document, Schema } from 'mongoose';

export interface IAwardCategory extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  slug: string;
  badgeLabel: string;
  description: string;
  eligibilityCriteria: string;
  accentColor: string;
  displayOrder: number;
  isActive: boolean;
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

const awardCategorySchema = new Schema<IAwardCategory>(
  {
    title: {
      type: String,
      required: [true, 'Award title is required'],
      unique: true,
      trim: true,
      minlength: [3, 'Award title must be at least 3 characters'],
      maxlength: [140, 'Award title cannot exceed 140 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    badgeLabel: {
      type: String,
      required: [true, 'Category badge label is required'],
      trim: true,
      maxlength: [48, 'Badge label cannot exceed 48 characters'],
      default: 'Excellence',
    },
    description: {
      type: String,
      required: [true, 'Award description is required'],
      trim: true,
      minlength: [15, 'Description must be at least 15 characters'],
      maxlength: [1500, 'Description cannot exceed 1500 characters'],
    },
    eligibilityCriteria: {
      type: String,
      required: [true, 'Eligibility criteria is required'],
      trim: true,
      minlength: [10, 'Eligibility criteria must be at least 10 characters'],
      maxlength: [1500, 'Eligibility criteria cannot exceed 1500 characters'],
    },
    accentColor: {
      type: String,
      trim: true,
      default: '#D4AF37',
    },
    displayOrder: {
      type: Number,
      default: 0,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

awardCategorySchema.pre('validate', function (next) {
  if (this.title && (!this.slug || this.isModified('title'))) {
    this.slug = slugify(this.title);
  }
  next();
});

awardCategorySchema.index({ title: 'text', description: 'text', badgeLabel: 'text' });

export const AwardCategory = mongoose.model<IAwardCategory>(
  'AwardCategory',
  awardCategorySchema
);

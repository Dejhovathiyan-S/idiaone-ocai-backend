import { z } from 'zod';

const phoneRegex = /^[+]?[0-9\s\-()]{7,20}$/;

const guardianInfoSchema = z.object({
  name: z
    .string({ required_error: 'Guardian full name is required' })
    .trim()
    .min(2, 'Guardian name must be at least 2 characters')
    .max(100, 'Guardian name cannot exceed 100 characters'),
  relationship: z
    .string({ required_error: 'Guardian relationship is required' })
    .trim()
    .min(2, 'Relationship must be at least 2 characters (e.g. Mother, Father, Legal Guardian)')
    .max(60, 'Relationship cannot exceed 60 characters'),
  mobile: z
    .string({ required_error: 'Guardian contact number is required' })
    .trim()
    .regex(phoneRegex, 'Please provide a valid guardian contact number'),
  email: z
    .string({ required_error: 'Guardian email address is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid guardian email address'),
});

export const createNominationSchema = z.object({
  body: z
    .object({
      nominateFor: z.enum(['Self', 'Someone'], {
        required_error: 'Please select whether nominating Self or Someone',
      }),
      nomineeName: z
        .string({ required_error: 'Nominee name is required' })
        .trim()
        .min(2, 'Nominee name must be at least 2 characters')
        .max(120, 'Nominee name cannot exceed 120 characters'),
      awardCategory: z
        .string({ required_error: 'Award category is required' })
        .trim()
        .min(1, 'Award category is required'),
      ageGroup: z.enum(['8-17', '18-25', '26-40', '41+'], {
        required_error: 'Age group is required',
      }),
      mobile: z
        .string({ required_error: 'Mobile number is required' })
        .trim()
        .regex(phoneRegex, 'Please provide a valid mobile number'),
      email: z
        .string({ required_error: 'Nominee email address is required' })
        .trim()
        .toLowerCase()
        .email('Please provide a valid nominee email address'),
      socialMediaUrl: z
        .string({ required_error: 'Social media profile URL is required' })
        .trim()
        .url('Please enter a valid URL (including https://)'),
      biography: z
        .string({ required_error: 'Introduction or short biography is required' })
        .trim()
        .min(30, 'Introduction / biography must be at least 30 characters')
        .max(2500, 'Biography cannot exceed 2500 characters'),
      nomineeImage: z
        .string()
        .trim()
        .max(1_500_000, 'Portrait image exceeds 1.5MB limit')
        .refine(
          (val) =>
            !val ||
            /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(val) ||
            /^https?:\/\/.+/.test(val),
          'Nominee image must be a valid JPG/PNG/WebP image or HTTPS URL'
        )
        .optional()
        .default(''),
      guardianInfo: guardianInfoSchema.optional(),
    })
    .superRefine((data, ctx) => {
      if (data.ageGroup === '8-17' && !data.guardianInfo) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['guardianInfo'],
          message:
            'Parent or legal guardian information (name, relationship, mobile, email) is required for nominees aged 8-17.',
        });
      }
    }),
});

export const updateNominationStatusSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Nomination ID is required'),
  }),
  body: z.object({
    status: z.enum(['Pending', 'Accepted', 'Rejected'], {
      required_error: 'Status must be Pending, Accepted, or Rejected',
    }),
    adminRemarks: z
      .string()
      .trim()
      .max(1000, 'Admin remarks cannot exceed 1000 characters')
      .optional()
      .default(''),
    juryScore: z
      .object({
        innovation: z.coerce.number().min(1).max(10),
        impact: z.coerce.number().min(1).max(10),
        clarity: z.coerce.number().min(1).max(10),
      })
      .optional(),
  }),
});

export const verifyNominationParamSchema = z.object({
  params: z.object({
    nominationId: z
      .string()
      .trim()
      .regex(/^OCAI-2026-\d{6}$/i, 'Invalid Nomination ID format (expected OCAI-2026-XXXXXX)'),
  }),
});

export const adminNominationsQuerySchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['Pending', 'Accepted', 'Rejected', 'all']).optional(),
    awardCategory: z.string().trim().optional(),
    ageGroup: z.enum(['8-17', '18-25', '26-40', '41+', 'all']).optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  }),
});

export const adminUsersQuerySchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    role: z.enum(['user', 'admin', 'all']).optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  }),
});

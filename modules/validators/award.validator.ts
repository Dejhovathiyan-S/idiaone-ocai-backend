import { z } from 'zod';

export const createAwardSchema = z.object({
  body: z.object({
    title: z
      .string({ required_error: 'Award title is required' })
      .trim()
      .min(3, 'Award title must be at least 3 characters')
      .max(140, 'Award title cannot exceed 140 characters'),
    badgeLabel: z
      .string()
      .trim()
      .min(2, 'Badge label must be at least 2 characters')
      .max(48, 'Badge label cannot exceed 48 characters')
      .optional()
      .default('Excellence'),
    description: z
      .string({ required_error: 'Award description is required' })
      .trim()
      .min(15, 'Description must be at least 15 characters')
      .max(1500, 'Description cannot exceed 1500 characters'),
    eligibilityCriteria: z
      .string({ required_error: 'Eligibility criteria is required' })
      .trim()
      .min(10, 'Eligibility criteria must be at least 10 characters')
      .max(1500, 'Eligibility criteria cannot exceed 1500 characters'),
    accentColor: z
      .string()
      .trim()
      .regex(/^#[0-9A-Fa-f]{6}$/, 'Accent color must be a valid 6-digit hex color')
      .optional()
      .default('#D4AF37'),
    displayOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
    isActive: z.boolean().optional().default(true),
  }),
});

export const updateAwardSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Award category ID is required'),
  }),
  body: z
    .object({
      title: z
        .string()
        .trim()
        .min(3, 'Award title must be at least 3 characters')
        .max(140, 'Award title cannot exceed 140 characters')
        .optional(),
      badgeLabel: z
        .string()
        .trim()
        .min(2, 'Badge label must be at least 2 characters')
        .max(48, 'Badge label cannot exceed 48 characters')
        .optional(),
      description: z
        .string()
        .trim()
        .min(15, 'Description must be at least 15 characters')
        .max(1500, 'Description cannot exceed 1500 characters')
        .optional(),
      eligibilityCriteria: z
        .string()
        .trim()
        .min(10, 'Eligibility criteria must be at least 10 characters')
        .max(1500, 'Eligibility criteria cannot exceed 1500 characters')
        .optional(),
      accentColor: z
        .string()
        .trim()
        .regex(/^#[0-9A-Fa-f]{6}$/, 'Accent color must be a valid 6-digit hex color')
        .optional(),
      displayOrder: z.coerce.number().int().min(0).max(999).optional(),
      isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided to update the award category',
    }),
});

export const listAwardsQuerySchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    active: z.enum(['true', 'false', 'all']).optional(),
    badge: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  }),
});

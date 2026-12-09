import { z } from 'zod';

const phoneRegex = /^[+]?[0-9\s\-()]{7,20}$/;
const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,128}$/;

export const registerSchema = z.object({
  body: z.object({
    name: z
      .string({ required_error: 'Full name is required' })
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name cannot exceed 100 characters'),
    email: z
      .string({ required_error: 'Email address is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password cannot exceed 128 characters')
      .regex(
        strongPasswordRegex,
        'Password must include uppercase, lowercase, number, and special character'
      ),
    mobile: z
      .string({ required_error: 'Mobile number is required' })
      .trim()
      .regex(phoneRegex, 'Please provide a valid mobile number (7-20 digits)'),
    organization: z
      .string()
      .trim()
      .max(120, 'Organization cannot exceed 120 characters')
      .optional()
      .default(''),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: 'Email address is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(1, 'Password is required'),
  }),
});

export const updateProfileSchema = z.object({
  body: z.object({
    name: z
      .string({ required_error: 'Full name is required' })
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name cannot exceed 100 characters'),
    mobile: z
      .string({ required_error: 'Mobile number is required' })
      .trim()
      .regex(phoneRegex, 'Please provide a valid mobile number (7-20 digits)'),
    organization: z
      .string()
      .trim()
      .max(120, 'Organization cannot exceed 120 characters')
      .optional()
      .default(''),
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(128)
      .regex(
        strongPasswordRegex,
        'New password must include uppercase, lowercase, number, and special character'
      ),
  }),
});

export const verifyTotpCodeSchema = z.object({
  body: z.object({
    code: z
      .string({ required_error: '6-digit verification code is required' })
      .trim()
      .regex(/^\d{6}$/, 'Verification code must be 6 digits'),
  }),
});

export const verify2faLoginSchema = z.object({
  body: z.object({
    tempToken: z.string().min(1, 'Temporary 2FA token is required'),
    code: z.string().trim().min(6, 'Authenticator or backup code is required'),
  }),
});

export const disable2faSchema = z.object({
  body: z.object({
    password: z.string().min(1, 'Password confirmation is required'),
  }),
});

export const regenerateBackupCodesSchema = z.object({
  body: z.object({
    password: z.string().min(1, 'Password confirmation is required'),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: 'Email address is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
    mobile: z
      .string({ required_error: 'Registered mobile number is required' })
      .trim()
      .regex(phoneRegex, 'Please provide a valid mobile number (7-20 digits)'),
  }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    resetToken: z.string().min(1, 'Password reset token is required'),
    newPassword: z
      .string({ required_error: 'New password is required' })
      .min(8, 'New password must be at least 8 characters')
      .max(128)
      .regex(
        strongPasswordRegex,
        'New password must include uppercase, lowercase, number, and special character'
      ),
    disable2fa: z.boolean().optional().default(false),
  }),
});

export const recover2faSchema = z.object({
  body: z.object({
    tempToken: z.string().min(1, 'Temporary 2FA session token is required'),
    password: z.string().min(1, 'Account password is required'),
    mobile: z
      .string({ required_error: 'Registered mobile number is required' })
      .trim()
      .regex(phoneRegex, 'Please provide a valid mobile number (7-20 digits)'),
  }),
});

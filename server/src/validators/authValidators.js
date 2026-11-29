import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password must be at most 128 characters');

export const registerStudentSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: passwordSchema,
  inviteCode: z.string().trim().max(32).optional().or(z.literal('')),
  department: z.string().trim().max(120).optional().or(z.literal('')),
  graduationYear: z.coerce.number().int().min(2000).max(2040).optional().nullable(),
});

export const registerInstitutionSchema = z.object({
  adminName: z.string().trim().min(2, 'Admin name must be at least 2 characters').max(100),
  adminEmail: z.string().trim().email('Valid admin email is required').toLowerCase(),
  password: passwordSchema,
  institutionName: z.string().trim().min(2, 'Institution name is required').max(160),
  institutionCode: z
    .string()
    .trim()
    .min(2, 'Institution code must be at least 2 characters')
    .max(24)
    .regex(/^[A-Za-z0-9_-]+$/, 'Institution code may only contain letters, numbers, - and _'),
  location: z.string().trim().max(120).optional().or(z.literal('')),
  website: z.string().trim().max(200).optional().or(z.literal('')),
  domain: z.string().trim().max(120).optional().or(z.literal('')),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateAccountProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  currentPassword: z.string().optional(),
  newPassword: passwordSchema.optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'Reset token is required'),
  newPassword: passwordSchema,
});

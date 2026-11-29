import { z } from 'zod';

export const createOfficerSchema = z.object({
  name: z.string().trim().min(2, 'Officer name is required').max(100),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const updateOfficerSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  isActive: z.boolean().optional(),
});

export const updateInstitutionSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  domain: z.string().trim().max(120).optional(),
  website: z.string().trim().max(200).optional(),
  location: z.string().trim().max(120).optional(),
  description: z.string().trim().max(600).optional(),
  departments: z.array(z.string().trim().min(1).max(100)).min(1).max(40).optional(),
  graduationBatches: z.array(z.coerce.number().int().min(2000).max(2040)).min(1).max(20).optional(),
  permissions: z
    .object({
      allowOfficerSkillView: z.boolean().optional(),
      requireStudentConsentForFeedback: z.boolean().optional(),
      allowStudentSelfJoin: z.boolean().optional(),
    })
    .optional(),
});

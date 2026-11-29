import { z } from 'zod';

export const createDriveSchema = z.object({
  companyName: z.string().trim().min(1, 'Company name is required').max(140),
  companyDescription: z.string().trim().max(1200).optional().default(''),
  jobRole: z.string().trim().min(1, 'Job role is required').max(140),
  jobType: z.enum(['FULL_TIME', 'INTERNSHIP']).optional().default('FULL_TIME'),
  packageDetails: z.string().trim().min(1, 'Package / stipend details required').max(140),
  location: z.string().trim().max(120).optional().default('On-site / Hybrid'),
  eligibilityCriteria: z.string().trim().max(400).optional().default(''),
  minCgpa: z.coerce.number().min(0).max(10).optional().default(0),
  maxBacklogsAllowed: z.coerce.number().int().min(0).max(50).optional().default(0),
  eligibleDepartments: z.array(z.string().trim()).optional().default([]),
  eligibleBatches: z.array(z.coerce.number().int()).optional().default([]),
  registrationDeadline: z.string().min(1, 'Registration deadline is required'),
  driveDate: z.string().min(1, 'Drive date is required'),
  status: z.enum(['UPCOMING', 'OPEN', 'CLOSED', 'COMPLETED', 'ARCHIVED']).optional().default('OPEN'),
});

export const updateDriveSchema = createDriveSchema.partial().extend({
  isArchived: z.boolean().optional(),
});

export const registerForDriveSchema = z.object({
  driveId: z.string().trim().min(1, 'Drive ID is required'),
});

export const updateRegistrationStatusSchema = z.object({
  status: z.enum(['REGISTERED', 'SHORTLISTED', 'SELECTED', 'REJECTED', 'WITHDRAWN']),
});

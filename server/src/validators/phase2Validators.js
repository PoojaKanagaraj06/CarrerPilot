import { z } from 'zod';
import { APPLICATION_SOURCE_TYPES, APPLICATION_STATUSES } from '../models/Application.js';
import { JOB_CATEGORIES, JOB_TYPES } from '../models/Job.js';

export const manualJobSchema = z.object({
  company: z.string().trim().min(1, 'Company name is required').max(120),
  title: z.string().trim().min(2, 'Job title is required').max(160),
  description: z.string().trim().min(10, 'Description is required').max(4000),
  skillsRequired: z.array(z.string().trim().min(1).max(50)).max(20).optional().default([]),
  location: z.string().trim().max(120).optional().default('Remote'),
  salaryOrStipend: z.string().trim().max(120).optional().default('Not disclosed'),
  experienceRequirement: z.string().trim().max(120).optional().default('0-1 years'),
  eligibilityCriteria: z.string().trim().max(300).optional().default('Open'),
  minCgpa: z.coerce.number().min(0).max(10).optional().default(0),
  maxBacklogs: z.coerce.number().int().min(0).max(50).optional().default(5),
  applicationDeadline: z.string().optional().nullable(),
  jobType: z.enum(JOB_TYPES).optional().default('FULL_TIME'),
  category: z.enum(JOB_CATEGORIES).optional().default('Software Developer'),
  originalSource: z.string().trim().max(120).optional().default('Manual URL Submission'),
  originalApplicationUrl: z
    .string()
    .trim()
    .url('Please provide a valid external application URL (https://...)'),
});

export const createApplicationSchema = z.object({
  company: z.string().trim().min(1, 'Company is required').max(120),
  role: z.string().trim().min(1, 'Role is required').max(160),
  originalJobUrl: z.string().trim().max(500).optional().default(''),
  sourceType: z.enum(APPLICATION_SOURCE_TYPES).optional().default('MANUAL'),
  appliedDate: z.string().optional().nullable(),
  resumeVersion: z.string().trim().max(40).optional().default('v1.0'),
  status: z.enum(APPLICATION_STATUSES).optional().default('SAVED'),
  salaryPackage: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(2000).optional().default(''),
  nextFollowUpDate: z.string().optional().nullable(),
}).superRefine((application, context) => {
  if (application.sourceType === 'EXTERNAL_JOB_LINK' && !application.originalJobUrl) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['originalJobUrl'],
      message: 'A job URL is required for external job link applications.',
    });
  }
});

export const updateApplicationSchema = z.object({
  status: z.enum(APPLICATION_STATUSES).optional(),
  appliedDate: z.string().optional().nullable(),
  resumeVersion: z.string().trim().max(40).optional(),
  salaryPackage: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(2000).optional(),
  nextFollowUpDate: z.string().optional().nullable(),
  rejectionReason: z.string().trim().max(500).optional(),
  finalResult: z.string().trim().max(200).optional(),
  offerDetails: z
    .object({
      ctc: z.string().trim().max(120).optional(),
      joiningDate: z.string().optional().nullable(),
      location: z.string().trim().max(120).optional(),
      notes: z.string().trim().max(500).optional(),
    })
    .optional(),
});

export const addRoundSchema = z.object({
  roundName: z.string().trim().min(1, 'Round name is required').max(120),
  scheduledAt: z.string().optional().nullable(),
  status: z.enum(['SCHEDULED', 'COMPLETED', 'PASSED', 'FAILED', 'CANCELLED']).optional().default('SCHEDULED'),
  notes: z.string().trim().max(600).optional().default(''),
});

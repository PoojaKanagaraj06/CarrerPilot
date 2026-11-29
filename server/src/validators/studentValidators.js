import { z } from 'zod';

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine(
    (val) => !val || /^https?:\/\/.+/i.test(val),
    'URL must start with http:// or https://'
  )
  .optional()
  .or(z.literal(''));

export const updateStudentProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  department: z.string().trim().max(120).optional(),
  graduationYear: z.coerce.number().int().min(2000).max(2040).nullable().optional(),
  rollNumber: z.string().trim().max(60).optional(),
  cgpa: z.coerce.number().min(0).max(10).nullable().optional(),
  activeBacklogs: z.coerce.number().int().min(0).max(50).optional(),
  phone: z.string().trim().max(30).optional(),
  location: z.string().trim().max(120).optional(),
  headline: z.string().trim().max(140).optional(),
  bio: z.string().trim().max(800).optional(),
  targetRoles: z.array(z.string().trim().min(1).max(60)).max(15).optional(),
  preferredLocations: z.array(z.string().trim().min(1).max(60)).max(15).optional(),
  links: z
    .object({
      github: optionalUrl,
      linkedin: optionalUrl,
      portfolio: optionalUrl,
      leetcode: optionalUrl,
    })
    .optional(),
  resume: z
    .object({
      fileName: z.string().trim().max(160).optional(),
      fileUrl: optionalUrl,
      versionLabel: z.string().trim().max(40).optional(),
    })
    .optional(),
  consent: z
    .object({
      shareSkillAnalyticsWithOfficer: z.boolean().optional(),
      shareInterviewFeedbackWithOfficer: z.boolean().optional(),
    })
    .optional(),
  notificationPreferences: z
    .object({
      followUpReminders: z.boolean().optional(),
      interviewAlerts: z.boolean().optional(),
      assessmentDeadlines: z.boolean().optional(),
      driveDeadlines: z.boolean().optional(),
      preparationReminders: z.boolean().optional(),
      jobDeadlineAlerts: z.boolean().optional(),
      emailNotifications: z.boolean().optional(),
    })
    .optional(),
});

export const joinInstitutionSchema = z.object({
  inviteCode: z.string().trim().min(3, 'Invitation code is required').max(32),
  department: z.string().trim().max(120).optional().or(z.literal('')),
  graduationYear: z.coerce.number().int().min(2000).max(2040).nullable().optional(),
  rollNumber: z.string().trim().max(60).optional().or(z.literal('')),
});

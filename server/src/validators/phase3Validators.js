import { z } from 'zod';
import { SKILL_CATEGORIES } from '../models/Skill.js';

export const createSkillSchema = z.object({
  name: z.string().trim().min(1, 'Skill name is required').max(80),
  category: z.enum(SKILL_CATEGORIES).default('CUSTOM'),
  preparationPercentage: z.coerce.number().min(0).max(100).optional().default(0),
  confidenceScore: z.coerce.number().int().min(1).max(5).optional().default(1),
  notes: z.string().trim().max(1000).optional().default(''),
});

export const updateSkillSchema = z.object({
  preparationPercentage: z.coerce.number().min(0).max(100).optional(),
  confidenceScore: z.coerce.number().int().min(1).max(5).optional(),
  questionsAttempted: z.coerce.number().int().min(0).optional(),
  correctAnswers: z.coerce.number().int().min(0).optional(),
  problemsSolved: z.coerce.number().int().min(0).optional(),
  practiceDurationMinutes: z.coerce.number().int().min(0).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const logPreparationSchema = z.object({
  skillId: z.string().trim().min(1, 'Skill ID is required'),
  date: z.string().optional(),
  durationMinutes: z.coerce.number().int().min(1, 'Duration must be at least 1 minute').max(720),
  questionsAttempted: z.coerce.number().int().min(0).optional().default(0),
  correctAnswers: z.coerce.number().int().min(0).optional().default(0),
  problemsSolved: z.coerce.number().int().min(0).optional().default(0),
  preparationPercentageAfter: z.coerce.number().min(0).max(100).optional().nullable(),
  confidenceScoreAfter: z.coerce.number().int().min(1).max(5).optional().nullable(),
  notes: z.string().trim().max(600).optional().default(''),
});

export const createInterviewSchema = z.object({
  applicationId: z.string().trim().min(1, 'Associated job application is required'),
  interviewRound: z.string().trim().min(1, 'Interview round is required').max(120),
  interviewDate: z.string().min(1, 'Interview date is required'),
  questionsAsked: z.array(z.string().trim().min(1)).optional().default([]),
  questionsAnsweredCorrectly: z.array(z.string().trim().min(1)).optional().default([]),
  questionsAnsweredIncorrectly: z.array(z.string().trim().min(1)).optional().default([]),
  technicalTopics: z.array(z.string().trim().min(1)).optional().default([]),
  codingQuestions: z.array(z.string().trim().min(1)).optional().default([]),
  communicationPerformance: z.coerce.number().int().min(1).max(5).optional().default(3),
  confidenceLevel: z.coerce.number().int().min(1).max(5).optional().default(3),
  interviewDifficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional().default('MEDIUM'),
  result: z.enum(['PENDING', 'PASSED', 'FAILED', 'ON_HOLD']).optional().default('PENDING'),
  personalReflections: z.string().trim().max(2000).optional().default(''),
});

export const updateInterviewSchema = createInterviewSchema.partial().omit({ applicationId: true });

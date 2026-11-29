import Interview from '../models/Interview.js';
import InterviewFeedback from '../models/InterviewFeedback.js';
import PreparationLog from '../models/PreparationLog.js';
import Skill from '../models/Skill.js';
import StudentProfile from '../models/StudentProfile.js';
import StudyPlan from '../models/StudyPlan.js';
import * as geminiService from '../services/geminiService.js';
import { analyzeWeaknesses } from '../services/intelligenceEngine.js';
import { ensureDefaultSkills } from '../services/skillService.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export async function getDailyRecommendation(req, res, next) {
  try {
    await ensureDefaultSkills(req.user._id);
    const [skills, logs, interviews] = await Promise.all([
      Skill.find({ userId: req.user._id }).lean(),
      PreparationLog.find({ userId: req.user._id }).sort({ date: -1 }).lean(),
      Interview.find({ studentId: req.user._id }).sort({ interviewDate: -1 }).lean(),
    ]);

    const recommendation = geminiService.buildDailyRecommendation({ skills, logs, interviews });
    return sendSuccess(res, { data: { recommendation } });
  } catch (err) {
    return next(err);
  }
}

export async function createStudyPlan(req, res, next) {
  try {
    await ensureDefaultSkills(req.user._id);
    const [skills, logs, interviews, profile] = await Promise.all([
      Skill.find({ userId: req.user._id }).lean(),
      PreparationLog.find({ userId: req.user._id }).sort({ date: -1 }).lean(),
      Interview.find({ studentId: req.user._id }).sort({ interviewDate: -1 }).lean(),
      StudentProfile.findOne({ userId: req.user._id }).lean(),
    ]);

    const targetRole = req.body.targetRole || profile?.targetRoles?.[0] || 'Software Developer';
    const generated = await geminiService.generateStudyPlan({
      targetRole,
      skills,
      logs,
      interviews,
    });

    const plan = await StudyPlan.create({
      studentId: req.user._id,
      targetRole,
      ...generated,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Personalized study plan generated.',
      data: { plan },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listStudyPlans(req, res, next) {
  try {
    const plans = await StudyPlan.find({ studentId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10);
    return sendSuccess(res, { data: { plans } });
  } catch (err) {
    return next(err);
  }
}

export async function toggleStudyTask(req, res, next) {
  try {
    const plan = await StudyPlan.findOne({ _id: req.params.planId, studentId: req.user._id });
    if (!plan) throw new AppError('Study plan not found.', 404, 'STUDY_PLAN_NOT_FOUND');

    const task = plan.dailyTasks.id(req.params.taskId);
    if (!task) throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');

    task.completed = !task.completed;
    await plan.save();
    return sendSuccess(res, { data: { plan } });
  } catch (err) {
    return next(err);
  }
}

export async function analyzeInterviewFeedback(req, res, next) {
  try {
    const interview = await Interview.findOne({
      _id: req.body.interviewId,
      studentId: req.user._id,
    }).lean();

    if (!interview) {
      throw new AppError('Interview record not found.', 404, 'INTERVIEW_NOT_FOUND');
    }

    const allInterviews = await Interview.find({ studentId: req.user._id }).lean();
    const analysis = await geminiService.analyzeInterviewRecord({ interview, allInterviews });

    const saved = await InterviewFeedback.create({
      studentId: req.user._id,
      interviewId: interview._id,
      detectedTopics: analysis.detectedTopics,
      repeatedWeaknesses: analysis.repeatedWeaknesses,
      strengths: analysis.strengths,
      recommendations: analysis.recommendations,
      source: analysis.source,
      structuredSummary: { actionSummary: analysis.actionSummary },
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Interview feedback analyzed.',
      data: { feedback: saved, analysis },
    });
  } catch (err) {
    return next(err);
  }
}

export async function explainSkillGap(req, res, next) {
  try {
    const skill = await Skill.findOne({ _id: req.body.skillId, userId: req.user._id }).lean();
    if (!skill) throw new AppError('Skill not found.', 404, 'SKILL_NOT_FOUND');

    const interviews = await Interview.find({ studentId: req.user._id }).lean();
    const explanation = await geminiService.generateSkillGapExplanation({ skill, interviews });
    return sendSuccess(res, { data: { explanation } });
  } catch (err) {
    return next(err);
  }
}

export async function getMockInterviewQuestions(req, res, next) {
  try {
    const targetRole = req.body.targetRole || 'Software Developer';
    const topics = Array.isArray(req.body.topics) ? req.body.topics : [];
    const result = await geminiService.generateMockQuestions({ targetRole, topics });
    return sendSuccess(res, { data: result });
  } catch (err) {
    return next(err);
  }
}

export async function getRevisionSuggestions(req, res, next) {
  try {
    await ensureDefaultSkills(req.user._id);
    const [skills, logs, interviews] = await Promise.all([
      Skill.find({ userId: req.user._id }).lean(),
      PreparationLog.find({ userId: req.user._id }).lean(),
      Interview.find({ studentId: req.user._id }).lean(),
    ]);

    const analysis = analyzeWeaknesses({ skills, logs, interviews });
    return sendSuccess(res, {
      data: {
        revisionNeeded: analysis.revisionNeeded,
        lowConfidenceSkills: analysis.lowConfidenceSkills,
        lowAccuracySkills: analysis.lowAccuracySkills,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function compareResumeJD(req, res, next) {
  try {
    const { resumeSummaryText = '', jobDescription = '' } = req.body;
    if (!jobDescription.trim()) {
      throw new AppError('Job description text is required.', 400, 'JD_REQUIRED');
    }

    const skills = await Skill.find({ userId: req.user._id }).lean();
    const comparison = await geminiService.compareResumeAndJobDescription({
      resumeSummaryText,
      jobDescription,
      skills,
    });

    return sendSuccess(res, { data: { comparison } });
  } catch (err) {
    return next(err);
  }
}

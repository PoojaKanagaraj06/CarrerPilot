import PreparationLog from '../models/PreparationLog.js';
import Skill from '../models/Skill.js';
import { buildPreparationAnalytics, ensureDefaultSkills } from '../services/skillService.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export async function listSkills(req, res, next) {
  try {
    await ensureDefaultSkills(req.user._id);
    const { category = '', search = '' } = req.query;

    const filter = { userId: req.user._id };
    if (category) filter.category = category;
    if (search.trim()) filter.name = new RegExp(search.trim(), 'i');

    const skills = await Skill.find(filter).sort({ category: 1, isCustom: 1, name: 1 });

    return sendSuccess(res, { data: { skills } });
  } catch (err) {
    return next(err);
  }
}

export async function createCustomSkill(req, res, next) {
  try {
    await ensureDefaultSkills(req.user._id);

    const existing = await Skill.findOne({
      userId: req.user._id,
      category: req.body.category,
      name: new RegExp(`^${req.body.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    });

    if (existing) {
      throw new AppError('This skill already exists in that category.', 409, 'SKILL_EXISTS');
    }

    const skill = await Skill.create({
      ...req.body,
      userId: req.user._id,
      isCustom: true,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Custom skill added.',
      data: { skill },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateSkill(req, res, next) {
  try {
    const skill = await Skill.findOne({ _id: req.params.id, userId: req.user._id });
    if (!skill) {
      throw new AppError('Skill not found.', 404, 'SKILL_NOT_FOUND');
    }

    const fields = [
      'preparationPercentage',
      'confidenceScore',
      'questionsAttempted',
      'correctAnswers',
      'problemsSolved',
      'practiceDurationMinutes',
      'notes',
    ];

    for (const f of fields) {
      if (req.body[f] !== undefined) {
        skill[f] = req.body[f];
      }
    }

    await skill.save();

    return sendSuccess(res, {
      message: 'Skill updated.',
      data: { skill },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteCustomSkill(req, res, next) {
  try {
    const skill = await Skill.findOne({ _id: req.params.id, userId: req.user._id });
    if (!skill) {
      throw new AppError('Skill not found.', 404, 'SKILL_NOT_FOUND');
    }
    if (!skill.isCustom) {
      throw new AppError('Core catalog skills cannot be deleted.', 400, 'CANNOT_DELETE_CORE_SKILL');
    }

    await skill.deleteOne();
    await PreparationLog.deleteMany({ userId: req.user._id, skillId: skill._id });

    return sendSuccess(res, { message: 'Custom skill deleted.' });
  } catch (err) {
    return next(err);
  }
}

export async function logPreparationSession(req, res, next) {
  try {
    const skill = await Skill.findOne({ _id: req.body.skillId, userId: req.user._id });
    if (!skill) {
      throw new AppError('Skill not found.', 404, 'SKILL_NOT_FOUND');
    }

    const attempted = req.body.questionsAttempted || 0;
    const correct = Math.min(req.body.correctAnswers || 0, attempted);

    skill.practiceDurationMinutes += req.body.durationMinutes;
    skill.questionsAttempted += attempted;
    skill.correctAnswers += correct;
    skill.problemsSolved += req.body.problemsSolved || 0;
    skill.lastPracticedAt = req.body.date ? new Date(req.body.date) : new Date();

    if (req.body.preparationPercentageAfter !== undefined && req.body.preparationPercentageAfter !== null) {
      skill.preparationPercentage = req.body.preparationPercentageAfter;
    }
    if (req.body.confidenceScoreAfter !== undefined && req.body.confidenceScoreAfter !== null) {
      skill.confidenceScore = req.body.confidenceScoreAfter;
    }
    await skill.save();

    const log = await PreparationLog.create({
      userId: req.user._id,
      skillId: skill._id,
      skillName: skill.name,
      category: skill.category,
      date: req.body.date ? new Date(req.body.date) : new Date(),
      durationMinutes: req.body.durationMinutes,
      questionsAttempted: attempted,
      correctAnswers: correct,
      problemsSolved: req.body.problemsSolved || 0,
      preparationPercentageAfter: skill.preparationPercentage,
      confidenceScoreAfter: skill.confidenceScore,
      notes: req.body.notes || '',
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Practice session logged.',
      data: { log, skill },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPreparationLogs(req, res, next) {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));
    const logs = await PreparationLog.find({ userId: req.user._id })
      .sort({ date: -1, createdAt: -1 })
      .limit(limit);

    return sendSuccess(res, { data: { logs } });
  } catch (err) {
    return next(err);
  }
}

export async function getPreparationAnalytics(req, res, next) {
  try {
    await ensureDefaultSkills(req.user._id);
    const [skills, logs] = await Promise.all([
      Skill.find({ userId: req.user._id }).lean(),
      PreparationLog.find({ userId: req.user._id }).sort({ date: -1 }).lean(),
    ]);

    const analytics = buildPreparationAnalytics(skills, logs);

    return sendSuccess(res, { data: analytics });
  } catch (err) {
    return next(err);
  }
}

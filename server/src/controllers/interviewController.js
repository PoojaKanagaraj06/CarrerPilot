import Application from '../models/Application.js';
import Interview from '../models/Interview.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export function detectRepeatedInterviewWeaknesses(interviews) {
  const topicCounts = new Map();
  const failedTopicCounts = new Map();

  for (const item of interviews) {
    const topics = item.technicalTopics || [];
    const incorrectCount = (item.questionsAnsweredIncorrectly || []).length;
    const isFailed = item.result === 'FAILED' || incorrectCount > 0;

    for (const rawTopic of topics) {
      const topic = rawTopic.trim();
      if (!topic) continue;
      topicCounts.set(topic, (topicCounts.get(topic) || 0) + 1);
      if (isFailed) {
        failedTopicCounts.set(topic, (failedTopicCounts.get(topic) || 0) + 1);
      }
    }
  }

  return Array.from(failedTopicCounts.entries())
    .map(([topic, failureCount]) => ({
      topic,
      failureCount,
      totalAppearances: topicCounts.get(topic) || failureCount,
    }))
    .filter((t) => t.failureCount >= 1)
    .sort((a, b) => b.failureCount - a.failureCount);
}

export async function listInterviews(req, res, next) {
  try {
    const { search = '', result = '', difficulty = '' } = req.query;
    const all = await Interview.find({ studentId: req.user._id })
      .sort({ interviewDate: -1 })
      .lean();

    let filtered = all;
    if (result) filtered = filtered.filter((i) => i.result === result);
    if (difficulty) filtered = filtered.filter((i) => i.interviewDifficulty === difficulty);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (i) =>
          i.company.toLowerCase().includes(q) ||
          i.role.toLowerCase().includes(q) ||
          (i.technicalTopics || []).some((t) => t.toLowerCase().includes(q)) ||
          (i.questionsAsked || []).some((qs) => qs.toLowerCase().includes(q)) ||
          (i.codingQuestions || []).some((cq) => cq.toLowerCase().includes(q))
      );
    }

    const repeatedWeaknesses = detectRepeatedInterviewWeaknesses(all);

    return sendSuccess(res, {
      data: {
        interviews: filtered,
        repeatedWeaknesses,
        totalRecorded: all.length,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createInterview(req, res, next) {
  try {
    const application = await Application.findOne({
      _id: req.body.applicationId,
      studentId: req.user._id,
    });

    if (!application) {
      throw new AppError(
        'Associated job application not found in your account.',
        404,
        'APPLICATION_NOT_FOUND'
      );
    }

    const interview = await Interview.create({
      ...req.body,
      studentId: req.user._id,
      institutionId: req.user.institutionId || null,
      company: application.company,
      role: application.role,
      interviewDate: new Date(req.body.interviewDate),
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Interview entry recorded in your journal.',
      data: { interview },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateInterview(req, res, next) {
  try {
    const interview = await Interview.findOne({
      _id: req.params.id,
      studentId: req.user._id,
    });

    if (!interview) {
      throw new AppError('Interview record not found.', 404, 'INTERVIEW_NOT_FOUND');
    }

    Object.assign(interview, req.body);
    if (req.body.interviewDate) {
      interview.interviewDate = new Date(req.body.interviewDate);
    }
    await interview.save();

    return sendSuccess(res, {
      message: 'Interview entry updated.',
      data: { interview },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteInterview(req, res, next) {
  try {
    const deleted = await Interview.findOneAndDelete({
      _id: req.params.id,
      studentId: req.user._id,
    });
    if (!deleted) {
      throw new AppError('Interview record not found.', 404, 'INTERVIEW_NOT_FOUND');
    }
    return sendSuccess(res, { message: 'Interview record removed.' });
  } catch (err) {
    return next(err);
  }
}

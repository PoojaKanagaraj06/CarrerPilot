import Application, { TERMINAL_STATUSES } from '../models/Application.js';
import Interview from '../models/Interview.js';
import PreparationLog from '../models/PreparationLog.js';
import RecruitmentDrive from '../models/RecruitmentDrive.js';
import Skill from '../models/Skill.js';
import StudyPlan from '../models/StudyPlan.js';
import { buildDailyRecommendation } from '../services/geminiService.js';
import { analyzeWeaknesses, computePlacementReadiness } from '../services/intelligenceEngine.js';
import { buildPreparationAnalytics, ensureDefaultSkills } from '../services/skillService.js';
import { normalizeApplicationSources } from '../services/applicationSources.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getStudentDashboard(req, res, next) {
  try {
    await ensureDefaultSkills(req.user._id);

    const [storedApplications, skills, logs, interviews, latestPlan] = await Promise.all([
      Application.find({ studentId: req.user._id }).sort({ updatedAt: -1 }).lean(),
      Skill.find({ userId: req.user._id }).lean(),
      PreparationLog.find({ userId: req.user._id }).sort({ date: -1 }).lean(),
      Interview.find({ studentId: req.user._id }).sort({ interviewDate: -1 }).lean(),
      StudyPlan.findOne({ studentId: req.user._id }).sort({ createdAt: -1 }).lean(),
    ]);
    const applications = normalizeApplicationSources(storedApplications);

    const interviewApplicationIds = new Set(applications.map((application) => String(application._id)));
    const trackedInterviews = interviews.filter((interview) =>
      interviewApplicationIds.has(String(interview.applicationId))
    );
    const readiness = computePlacementReadiness({ skills, logs, interviews: trackedInterviews });
    const prepAnalytics = buildPreparationAnalytics(skills, logs);
    const weaknessReport = analyzeWeaknesses({ skills, logs, interviews: trackedInterviews });
    const dailyRecommendation = buildDailyRecommendation({ skills, logs, interviews: trackedInterviews });

    const now = new Date();
    const upcomingInterviews = [];
    for (const app of applications) {
      for (const round of app.interviewRounds || []) {
        if (round.status === 'SCHEDULED' && round.scheduledAt && new Date(round.scheduledAt) >= now) {
          upcomingInterviews.push({
            applicationId: app._id,
            company: app.company,
            role: app.role,
            roundName: round.roundName,
            scheduledAt: round.scheduledAt,
          });
        }
      }
    }
    upcomingInterviews.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));

    const assessmentsPending = applications.filter((a) => a.status === 'ASSESSMENT').length;
    const activeApplications = applications.filter((a) => !TERMINAL_STATUSES.has(a.status)).length;

    const upcomingDeadlines = [];
    for (const app of applications) {
      if (app.nextFollowUpDate && new Date(app.nextFollowUpDate) >= now && !TERMINAL_STATUSES.has(app.status)) {
        upcomingDeadlines.push({
          type: 'FOLLOW_UP',
          title: `Follow up: ${app.company} (${app.role})`,
          date: app.nextFollowUpDate,
        });
      }
    }
    if (req.user.institutionId) {
      const drives = await RecruitmentDrive.find({
        institutionId: req.user.institutionId,
        isArchived: false,
        status: { $in: ['OPEN', 'UPCOMING'] },
        registrationDeadline: { $gte: now },
      })
        .sort({ registrationDeadline: 1 })
        .limit(3)
        .lean();

      for (const d of drives) {
        upcomingDeadlines.push({
          type: 'CAMPUS_DRIVE',
          title: `Campus Drive: ${d.companyName} (${d.jobRole})`,
          date: d.registrationDeadline,
        });
      }
    }

    upcomingDeadlines.sort((a, b) => new Date(a.date) - new Date(b.date));

    const aiRecommendedTasks = latestPlan?.dailyTasks?.length
      ? latestPlan.dailyTasks.slice(0, 4)
      : weaknessReport.topWeaknesses.slice(0, 3).map((w, idx) => ({
          day: `Priority ${idx + 1}`,
          topic: w.name,
          task: w.reasons[0] || `Practice ${w.name}`,
          durationMinutes: 30,
          completed: false,
        }));

    return sendSuccess(res, {
      data: {
        widgets: {
          readinessScore: readiness.sufficientData ? readiness.overallScore : null,
          readinessSufficientData: readiness.sufficientData,
          totalApplications: applications.length,
          activeApplications,
          upcomingInterviewsCount: upcomingInterviews.length,
          assessmentsPending,
          totalPreparationHours: prepAnalytics.summary.totalPracticeHours,
          overallPreparationAvg: prepAnalytics.summary.overallPreparationAvg,
          overallConfidenceAvg: prepAnalytics.summary.overallConfidenceAvg,
        },
        dailyRecommendation,
        aiRecommendedTasks,
        skillCategories: prepAnalytics.categoryStats,
        weeklyPreparationChart: prepAnalytics.weeklyChart,
        confidenceGaps: prepAnalytics.confidenceGaps.slice(0, 5),
        recentInterviewFeedback: trackedInterviews.slice(0, 4).map((i) => ({
          id: i._id,
          company: i.company,
          role: i.role,
          round: i.interviewRound,
          date: i.interviewDate,
          result: i.result,
          confidenceLevel: i.confidenceLevel,
          communicationPerformance: i.communicationPerformance,
        })),
        upcomingInterviews: upcomingInterviews.slice(0, 4),
        upcomingDeadlines: upcomingDeadlines.slice(0, 6),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getReadinessAnalytics(req, res, next) {
  try {
    await ensureDefaultSkills(req.user._id);
    const [skills, logs, interviews, applications] = await Promise.all([
      Skill.find({ userId: req.user._id }).lean(),
      PreparationLog.find({ userId: req.user._id }).sort({ date: -1 }).lean(),
      Interview.find({ studentId: req.user._id }).sort({ interviewDate: -1 }).lean(),
      Application.find({ studentId: req.user._id }).lean(),
    ]);
    const applicationIds = new Set(
      normalizeApplicationSources(applications).map((application) => String(application._id))
    );
    const trackedInterviews = interviews.filter((interview) =>
      applicationIds.has(String(interview.applicationId))
    );

    const readiness = computePlacementReadiness({ skills, logs, interviews: trackedInterviews });
    const weaknessAnalysis = analyzeWeaknesses({ skills, logs, interviews: trackedInterviews });

    return sendSuccess(res, {
      data: {
        readiness,
        weaknessAnalysis,
      },
    });
  } catch (err) {
    return next(err);
  }
}

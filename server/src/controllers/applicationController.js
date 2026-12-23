import Application, { APPLICATION_STATUSES, TERMINAL_STATUSES } from '../models/Application.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';
import {
  normalizeApplicationSource,
  normalizeApplicationSources,
} from '../services/applicationSources.js';

export function computeApplicationAnalytics(applications) {
  const allowedApplications = normalizeApplicationSources(applications);
  const total = allowedApplications.length;
  const appliedStatuses = new Set([
    'APPLIED',
    'SHORTLISTED',
    'ASSESSMENT',
    'ASSESSMENT_COMPLETED',
    'INTERVIEW',
    'OFFER_RECEIVED',
    'REJECTED',
    'ON_HOLD',
    'WITHDRAWN',
  ]);
  const interviewReachedStatuses = new Set(['INTERVIEW', 'OFFER_RECEIVED']);

  const appliedCount = allowedApplications.filter((a) => appliedStatuses.has(a.status)).length;
  const activeCount = allowedApplications.filter((a) => !TERMINAL_STATUSES.has(a.status)).length;
  const interviewCount = allowedApplications.filter(
    (a) => interviewReachedStatuses.has(a.status) || (a.interviewRounds || []).length > 0
  ).length;
  const offerCount = allowedApplications.filter((a) => a.status === 'OFFER_RECEIVED').length;
  const rejectedCount = allowedApplications.filter((a) => a.status === 'REJECTED').length;

  const statusDistribution = APPLICATION_STATUSES.map((status) => ({
    status,
    count: allowedApplications.filter((a) => a.status === status).length,
  }));

  const sourceMap = new Map();
  const companyMap = new Map();
  for (const app of allowedApplications) {
    sourceMap.set(app.sourceType, (sourceMap.get(app.sourceType) || 0) + 1);
    companyMap.set(app.company, (companyMap.get(app.company) || 0) + 1);
  }

  return {
    totalApplications: total,
    appliedCount,
    activeApplications: activeCount,
    interviewCount,
    offerCount,
    rejectedCount,
    interviewConversionRate: appliedCount ? Math.round((interviewCount / appliedCount) * 100) : 0,
    rejectionRate: appliedCount ? Math.round((rejectedCount / appliedCount) * 100) : 0,
    offerRate: appliedCount ? Math.round((offerCount / appliedCount) * 100) : 0,
    statusDistribution,
    sourceBreakdown: Array.from(sourceMap.entries()).map(([sourceType, count]) => ({
      sourceType,
      count,
    })),
    companyBreakdown: Array.from(companyMap.entries())
      .map(([company, count]) => ({ company, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
  };
}

export async function listApplications(req, res, next) {
  try {
    const { status = '', search = '' } = req.query;
    const storedApplications = await Application.find({ studentId: req.user._id })
      .sort({ updatedAt: -1 })
      .lean();
    const allApplications = normalizeApplicationSources(storedApplications);

    let filtered = allApplications;
    if (status) {
      filtered = filtered.filter((a) => a.status === status);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (a) =>
          a.company.toLowerCase().includes(q) ||
          a.role.toLowerCase().includes(q) ||
          a.sourceType.toLowerCase().includes(q)
      );
    }

    const analytics = computeApplicationAnalytics(allApplications);

    return sendSuccess(res, {
      data: {
        applications: filtered,
        analytics,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createApplication(req, res, next) {
  try {
    const application = await Application.create({
      ...req.body,
      studentId: req.user._id,
      institutionId: req.user.institutionId || null,
      appliedDate: req.body.appliedDate ? new Date(req.body.appliedDate) : null,
      nextFollowUpDate: req.body.nextFollowUpDate ? new Date(req.body.nextFollowUpDate) : null,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Application added to your tracker.',
      data: { application },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateApplication(req, res, next) {
  try {
    const storedApplication = await Application.findOne({
      _id: req.params.id,
      studentId: req.user._id,
    }).lean();

    const normalizedApplication = normalizeApplicationSource(storedApplication);
    if (!normalizedApplication) {
      throw new AppError('Application not found.', 404, 'APPLICATION_NOT_FOUND');
    }
    const application = await Application.findById(storedApplication._id);
    if (!application) throw new AppError('Application not found.', 404, 'APPLICATION_NOT_FOUND');
    application.sourceType = normalizedApplication.sourceType;

    const fields = [
      'status',
      'resumeVersion',
      'salaryPackage',
      'notes',
      'rejectionReason',
      'finalResult',
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        application[f] = req.body[f];
      }
    }
    if (req.body.appliedDate !== undefined) {
      application.appliedDate = req.body.appliedDate ? new Date(req.body.appliedDate) : null;
    }
    if (req.body.nextFollowUpDate !== undefined) {
      application.nextFollowUpDate = req.body.nextFollowUpDate
        ? new Date(req.body.nextFollowUpDate)
        : null;
    }
    if (req.body.offerDetails) {
      application.offerDetails = {
        ...application.offerDetails?.toObject?.(),
        ...req.body.offerDetails,
        joiningDate: req.body.offerDetails.joiningDate
          ? new Date(req.body.offerDetails.joiningDate)
          : application.offerDetails?.joiningDate || null,
      };
    }

    await application.save();

    return sendSuccess(res, {
      message: 'Application updated.',
      data: { application: { ...application.toObject(), sourceType: normalizedApplication.sourceType } },
    });
  } catch (err) {
    return next(err);
  }
}

export async function addInterviewRound(req, res, next) {
  try {
    const storedApplication = await Application.findOne({
      _id: req.params.id,
      studentId: req.user._id,
    }).lean();

    const normalizedApplication = normalizeApplicationSource(storedApplication);
    if (!normalizedApplication) {
      throw new AppError('Application not found.', 404, 'APPLICATION_NOT_FOUND');
    }
    const application = await Application.findById(storedApplication._id);
    if (!application) throw new AppError('Application not found.', 404, 'APPLICATION_NOT_FOUND');
    application.sourceType = normalizedApplication.sourceType;

    application.interviewRounds.push({
      roundName: req.body.roundName,
      scheduledAt: req.body.scheduledAt ? new Date(req.body.scheduledAt) : null,
      status: req.body.status || 'SCHEDULED',
      notes: req.body.notes || '',
    });

    if (application.status === 'SAVED' || application.status === 'APPLIED' || application.status === 'SHORTLISTED') {
      application.status = 'INTERVIEW';
    }

    await application.save();

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Interview round added.',
      data: { application: { ...application.toObject(), sourceType: normalizedApplication.sourceType } },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteApplication(req, res, next) {
  try {
    const application = await Application.findOne({
      _id: req.params.id,
      studentId: req.user._id,
    }).lean();

    if (!application || !normalizeApplicationSource(application)) {
      throw new AppError('Application not found.', 404, 'APPLICATION_NOT_FOUND');
    }

    await Application.deleteOne({ _id: application._id, studentId: req.user._id });
    return sendSuccess(res, { message: 'Application removed.' });
  } catch (err) {
    return next(err);
  }
}

import Job from '../models/Job.js';
import JobSource from '../models/JobSource.js';
import StudentProfile from '../models/StudentProfile.js';
import { computeDedupeKey, ensureJobSourcesAndSync } from '../services/jobAdapters.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export async function listJobs(req, res, next) {
  try {
    await ensureJobSourcesAndSync({ onlyIfEmpty: true });

    const {
      search = '',
      category = '',
      location = '',
      jobType = '',
      skill = '',
      eligibleOnly = 'false',
      savedOnly = 'false',
      sort = 'latest',
      page = '1',
      limit = '20',
    } = req.query;

    const filter = {};
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ company: regex }, { title: regex }, { description: regex }];
    }
    if (category) filter.category = category;
    if (location.trim()) filter.location = new RegExp(location.trim(), 'i');
    if (jobType) filter.jobType = jobType;
    if (skill.trim()) {
      filter.skillsRequired = { $elemMatch: { $regex: new RegExp(skill.trim(), 'i') } };
    }
    if (savedOnly === 'true') {
      filter.savedBy = req.user._id;
    }

    if (eligibleOnly === 'true') {
      const profile = await StudentProfile.findOne({ userId: req.user._id });
      const cgpa = profile?.cgpa ?? 0;
      const backlogs = profile?.activeBacklogs ?? 0;
      filter.minCgpa = { $lte: cgpa };
      filter.maxBacklogs = { $gte: backlogs };
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const sortObj = sort === 'deadline' ? { applicationDeadline: 1, datePosted: -1 } : { datePosted: -1 };

    const [jobs, total] = await Promise.all([
      Job.find(filter)
        .sort(sortObj)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Job.countDocuments(filter),
    ]);

    const userIdStr = String(req.user._id);
    const enriched = jobs.map((job) => ({
      ...job,
      isSaved: (job.savedBy || []).some((id) => String(id) === userIdStr),
      isInterested: (job.interestedBy || []).some((id) => String(id) === userIdStr),
    }));

    return sendSuccess(res, {
      data: { jobs: enriched },
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function submitManualJob(req, res, next) {
  try {
    const dedupeKey = computeDedupeKey({
      company: req.body.company,
      title: req.body.title,
      location: req.body.location,
    });

    const existing = await Job.findOne({ dedupeKey });
    if (existing) {
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Duplicate job detected; returning existing listing.',
        data: { job: existing, deduplicated: true },
      });
    }

    const job = await Job.create({
      ...req.body,
      applicationDeadline: req.body.applicationDeadline ? new Date(req.body.applicationDeadline) : null,
      dedupeKey,
      sourceAdapter: 'manual_submission',
      isDemo: false,
      submittedBy: req.user._id,
      datePosted: new Date(),
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'External job submitted to discovery board.',
      data: { job, deduplicated: false },
    });
  } catch (err) {
    return next(err);
  }
}

export async function toggleSaveJob(req, res, next) {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) throw new AppError('Job listing not found.', 404, 'JOB_NOT_FOUND');

    const userId = req.user._id;
    const exists = job.savedBy.some((id) => String(id) === String(userId));
    if (exists) {
      job.savedBy = job.savedBy.filter((id) => String(id) !== String(userId));
    } else {
      job.savedBy.push(userId);
    }
    await job.save();

    return sendSuccess(res, {
      message: exists ? 'Removed from saved jobs.' : 'Job saved.',
      data: { isSaved: !exists, jobId: job._id },
    });
  } catch (err) {
    return next(err);
  }
}

export async function toggleInterestedJob(req, res, next) {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) throw new AppError('Job listing not found.', 404, 'JOB_NOT_FOUND');

    const userId = req.user._id;
    const exists = job.interestedBy.some((id) => String(id) === String(userId));
    if (exists) {
      job.interestedBy = job.interestedBy.filter((id) => String(id) !== String(userId));
    } else {
      job.interestedBy.push(userId);
    }
    await job.save();

    return sendSuccess(res, {
      message: exists ? 'Interest cleared.' : 'Marked as interested.',
      data: { isInterested: !exists, jobId: job._id },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listJobSources(_req, res, next) {
  try {
    await ensureJobSourcesAndSync({ onlyIfEmpty: true });
    const sources = await JobSource.find().sort({ name: 1 });
    return sendSuccess(res, { data: { sources } });
  } catch (err) {
    return next(err);
  }
}

export async function syncJobSources(_req, res, next) {
  try {
    const result = await ensureJobSourcesAndSync({ onlyIfEmpty: false });
    return sendSuccess(res, {
      message: `Sync complete: ${result.inserted} new listing(s) added, ${result.duplicatesSkipped} duplicate(s) skipped.`,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

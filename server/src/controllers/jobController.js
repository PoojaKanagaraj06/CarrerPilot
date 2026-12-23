import Job from '../models/Job.js';
import JobSource from '../models/JobSource.js';
import StudentProfile from '../models/StudentProfile.js';
import {
  computeDedupeKey,
  ensureJobSourcesAndSync,
  ensureJobSourcesAreFresh,
} from '../services/jobAdapters.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export async function listJobs(req, res, next) {
  try {
    await ensureJobSourcesAreFresh();

    const {
      search = '',
      category = '',
      location = '',
      jobType = '',
      skill = '',
      eligibleOnly = 'false',
      sort = 'latest',
      page = '1',
      limit = '20',
    } = req.query;

    const filter = {
      isDemo: { $ne: true },
      sourceAdapter: { $ne: 'remotive_public' },
      $and: [
        {
          $or: [
            { sourceAdapter: { $ne: 'jobicy_india' } },
            { datePosted: { $gte: new Date(Date.now() - 7 * 86400000) } },
          ],
        },
      ],
    };
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$and.push({ $or: [{ company: regex }, { title: regex }, { description: regex }] });
    }
    if (category) filter.category = category;
    if (location.trim()) filter.location = new RegExp(location.trim(), 'i');
    if (jobType) filter.jobType = jobType;
    if (skill.trim()) {
      filter.skillsRequired = { $elemMatch: { $regex: new RegExp(skill.trim(), 'i') } };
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

    return sendSuccess(res, {
      data: { jobs },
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

export async function listJobSources(_req, res, next) {
  try {
    await ensureJobSourcesAreFresh();

    const sources = await JobSource.find({
      adapterKey: { $nin: ['demo_catalog', 'remotive_public'] },
    }).sort({ name: 1 });
    return sendSuccess(res, { data: { sources } });
  } catch (err) {
    return next(err);
  }
}

export async function syncJobSources(_req, res, next) {
  try {
    const result = await ensureJobSourcesAndSync();
    return sendSuccess(res, {
      message: `Sync complete: ${result.inserted} new listing(s) added, ${result.updated} existing listing(s) refreshed.`,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

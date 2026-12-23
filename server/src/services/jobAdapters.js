import crypto from 'crypto';
import Job from '../models/Job.js';
import JobSource from '../models/JobSource.js';
import { AppError } from '../utils/apiResponse.js';

const JOBICY_API_URL =
  'https://jobicy.com/api/jobs?count=100&geo=india&industry=engineering,data-science&type=full-time,internship';
const REQUEST_TIMEOUT_MS = 10000;
const MAX_SOURCE_AGE_MS = 15 * 60 * 1000;

function getJobCategory(item) {
  const industries = Array.isArray(item.jobIndustry) ? item.jobIndustry.join(' ') : '';
  if (/data/i.test(industries)) return 'Data Engineer';
  if (/software|engineering/i.test(industries)) return 'Software Developer';
  return 'Other technology roles';
}

export function computeDedupeKey({ company, title, location = '' }) {
  const normalize = (str) =>
    String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const composite = `${normalize(company)}|${normalize(title)}|${normalize(location)}`;
  return crypto.createHash('sha256').update(composite).digest('hex').slice(0, 32);
}

async function fetchIndiaJobs() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(JOBICY_API_URL, { signal: controller.signal });
    if (!response.ok) {
      throw new AppError(
        `Jobicy India job feed returned HTTP ${response.status}.`,
        502,
        'JOB_SOURCE_UNAVAILABLE'
      );
    }

    const payload = await response.json();
    if (!Array.isArray(payload.jobs)) {
      throw new AppError('Jobicy returned an invalid job feed response.', 502, 'INVALID_JOB_SOURCE_RESPONSE');
    }

    return payload.jobs
      .filter(
        (item) =>
          item.jobTitle &&
          item.companyName &&
          item.url &&
          !/\bchina\b/i.test(item.jobGeo || '')
      )
      .map((item) => ({
        company: item.companyName,
        title: item.jobTitle,
        description: (item.jobDescription || item.jobExcerpt || '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&nbsp;/g, ' ')
          .replace(/&amp;/g, '&')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 800),
        skillsRequired: [],
        location: item.jobGeo || 'India (remote eligible)',
        salaryOrStipend: item.salary || 'See source posting',
        experienceRequirement: item.jobLevel || 'See source posting',
        eligibilityCriteria: 'Remote role matching the India region filter; verify eligibility in the original posting.',
        applicationDeadline: item.expiryDate ? new Date(item.expiryDate) : null,
        jobType: Array.isArray(item.jobTypeSlugs) && item.jobTypeSlugs.includes('internship')
          ? 'INTERNSHIP'
          : 'FULL_TIME',
        category: getJobCategory(item),
        originalSource: 'Jobicy',
        sourceAdapter: 'jobicy_india',
        originalApplicationUrl: item.url,
        isDemo: false,
        datePosted: item.pubDate ? new Date(item.pubDate) : new Date(),
      }));
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      `Could not fetch the Jobicy India job feed: ${error.message}`,
      502,
      'JOB_SOURCE_UNAVAILABLE'
    );
  } finally {
    clearTimeout(timeout);
  }
}

export const JOB_ADAPTERS = [
  {
    adapterKey: 'jobicy_india',
    name: 'Jobicy India-Eligible Remote Jobs',
    type: 'OFFICIAL_API',
    baseUrl: 'https://jobicy.com/api/jobs',
    attributionText: 'India-region remote jobs from the Jobicy public API. Apply through the original Jobicy posting.',
    requiresCredentials: false,
    isConfigured: () => true,
    fetchJobs: fetchIndiaJobs,
  },
];

let syncInProgress;

export function ensureJobSourcesAndSync() {
  if (!syncInProgress) {
    syncInProgress = syncJobSources().finally(() => {
      syncInProgress = null;
    });
  }
  return syncInProgress;
}

export async function ensureJobSourcesAreFresh() {
  const source = await JobSource.findOne({ adapterKey: 'jobicy_india' }).select('lastSyncedAt').lean();
  if (source?.lastSyncedAt && Date.now() - source.lastSyncedAt.getTime() < MAX_SOURCE_AGE_MS) {
    return { inserted: 0, updated: 0 };
  }
  return ensureJobSourcesAndSync();
}

async function syncJobSources() {
  let inserted = 0;
  let updated = 0;

  for (const adapter of JOB_ADAPTERS) {
    const jobs = await adapter.fetchJobs();

    for (const job of jobs) {
      const dedupeKey = computeDedupeKey({
        company: job.company,
        title: job.title,
        location: job.location,
      });
      const result = await Job.updateOne(
        { dedupeKey },
        { $set: job, $setOnInsert: { dedupeKey } },
        { upsert: true }
      );

      if (result.upsertedCount) {
        inserted += 1;
      } else {
        updated += 1;
      }
    }

    await JobSource.findOneAndUpdate(
      { adapterKey: adapter.adapterKey },
      {
        name: adapter.name,
        adapterKey: adapter.adapterKey,
        type: adapter.type,
        baseUrl: adapter.baseUrl,
        attributionText: adapter.attributionText,
        requiresCredentials: adapter.requiresCredentials,
        isConfigured: adapter.isConfigured(),
        isEnabled: true,
        lastSyncedAt: new Date(),
        lastSyncCount: jobs.length,
      },
      { upsert: true, new: true }
    );
  }

  const sources = await JobSource.find({ adapterKey: { $nin: ['demo_catalog', 'remotive_public'] } }).sort({ name: 1 });
  return { inserted, updated, sources };
}

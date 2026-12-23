import { APPLICATION_SOURCE_TYPES } from '../models/Application.js';

const DISCOVERY_SOURCE_PATTERN = /\b(jobicy|remotive|partner feed|careerpilot demo catalog)\b/i;
const PLACEMENT_SOURCE_PATTERN = /\b(campus|drive|placement|on[- ]campus)\b/i;

export function normalizeApplicationSource(application) {
  if (!application) return null;

  const record = typeof application.toObject === 'function' ? application.toObject() : application;
  const legacySource = String(record.sourcePlatform || '');

  if (record.jobId || DISCOVERY_SOURCE_PATTERN.test(legacySource)) {
    return null;
  }

  let sourceType = record.sourceType;
  if (!APPLICATION_SOURCE_TYPES.includes(sourceType)) {
    if (PLACEMENT_SOURCE_PATTERN.test(legacySource)) {
      sourceType = 'PLACEMENT_BASED';
    } else {
      sourceType = record.originalJobUrl ? 'EXTERNAL_JOB_LINK' : 'MANUAL';
    }
  }

  const normalized = { ...record };
  delete normalized.jobId;
  delete normalized.sourcePlatform;
  return { ...normalized, sourceType };
}

export function normalizeApplicationSources(applications) {
  return applications.map(normalizeApplicationSource).filter(Boolean);
}

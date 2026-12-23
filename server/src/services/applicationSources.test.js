import { describe, expect, it } from 'vitest';
import { computeApplicationAnalytics } from '../controllers/applicationController.js';
import { createApplicationSchema } from '../validators/phase2Validators.js';
import { normalizeApplicationSources } from './applicationSources.js';

describe('application source boundaries', () => {
  it('only includes placement, manual, and external-link records in analytics', () => {
    const analytics = computeApplicationAnalytics([
      { _id: 'placement', sourceType: 'PLACEMENT_BASED', status: 'APPLIED', company: 'A' },
      { _id: 'manual', sourceType: 'MANUAL', status: 'SAVED', company: 'B' },
      { _id: 'external', sourceType: 'EXTERNAL_JOB_LINK', status: 'INTERVIEW', company: 'C' },
      {
        _id: 'discovery',
        jobId: 'job-record-id',
        sourcePlatform: 'Jobicy',
        status: 'APPLIED',
        company: 'D',
      },
    ]);

    expect(analytics.totalApplications).toBe(3);
    expect(analytics.appliedCount).toBe(2);
    expect(analytics.sourceBreakdown.map((source) => source.sourceType).sort()).toEqual([
      'EXTERNAL_JOB_LINK',
      'MANUAL',
      'PLACEMENT_BASED',
    ]);
  });

  it('normalizes legacy allowed sources and strips discovery references', () => {
    const applications = normalizeApplicationSources([
      { _id: 'campus', sourcePlatform: 'Campus Drive' },
      { _id: 'manual', sourcePlatform: 'Manual Entry' },
      { _id: 'external', sourcePlatform: 'Company Career Page', originalJobUrl: 'https://example.com/job' },
      { _id: 'discovery', sourcePlatform: 'Jobicy', jobId: 'job-record-id' },
    ]);

    expect(applications.map((application) => application.sourceType)).toEqual([
      'PLACEMENT_BASED',
      'MANUAL',
      'EXTERNAL_JOB_LINK',
    ]);
    expect(applications[0]).not.toHaveProperty('sourcePlatform');
    expect(applications[0]).not.toHaveProperty('jobId');
  });

  it('rejects unapproved sources and requires a URL for external applications', () => {
    const baseApplication = { company: 'Example', role: 'Engineer' };

    expect(createApplicationSchema.safeParse({
      ...baseApplication,
      sourceType: 'JOBICY',
    }).success).toBe(false);
    expect(createApplicationSchema.safeParse({
      ...baseApplication,
      sourceType: 'EXTERNAL_JOB_LINK',
    }).success).toBe(false);
    expect(createApplicationSchema.safeParse({
      ...baseApplication,
      sourceType: 'EXTERNAL_JOB_LINK',
      originalJobUrl: 'https://example.com/job',
    }).success).toBe(true);
  });
});

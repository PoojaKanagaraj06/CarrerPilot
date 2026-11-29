import crypto from 'crypto';
import Job from '../models/Job.js';
import JobSource from '../models/JobSource.js';

export function computeDedupeKey({ company, title, location = '' }) {
  const normalize = (str) =>
    String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const composite = `${normalize(company)}|${normalize(title)}|${normalize(location)}`;
  return crypto.createHash('sha256').update(composite).digest('hex').slice(0, 32);
}

const DEMO_CATALOG_JOBS = [
  {
    company: 'NimbusCloud Systems (Demo)',
    title: 'Software Developer — Backend Services',
    description:
      '[DEMO LISTING] Build scalable REST APIs and microservices using Node.js, PostgreSQL/MongoDB, and Docker. Ideal for 2026/2027 graduates with strong DSA and SQL fundamentals.',
    skillsRequired: ['JavaScript', 'Node.js', 'Express.js', 'SQL', 'MongoDB', 'Docker'],
    location: 'Bengaluru, India',
    salaryOrStipend: '10 - 14 LPA',
    experienceRequirement: '0-1 years',
    eligibilityCriteria: 'B.E./B.Tech CSE/IT, Min 7.0 CGPA, 0 active backlogs',
    minCgpa: 7.0,
    maxBacklogs: 0,
    applicationDeadline: new Date(Date.now() + 18 * 86400000),
    jobType: 'FULL_TIME',
    category: 'Software Developer',
    originalSource: 'CareerPilot Demo Catalog',
    sourceAdapter: 'demo_catalog',
    originalApplicationUrl: 'https://example.com/careers/nimbuscloud-backend-sde',
    isDemo: true,
    datePosted: new Date(Date.now() - 1 * 86400000),
  },
  {
    company: 'Veridian FinTech (Demo)',
    title: 'Full Stack Developer Intern',
    description:
      '[DEMO LISTING] Work with React, TypeScript/JavaScript, and Node.js to build analytics dashboards and payment workflows. 6-month internship with PPO opportunity.',
    skillsRequired: ['React', 'JavaScript', 'Node.js', 'HTML', 'CSS', 'SQL'],
    location: 'Hyderabad, India',
    salaryOrStipend: '45,000 / month',
    experienceRequirement: 'Internship (Final / Pre-final year)',
    eligibilityCriteria: 'Min 7.5 CGPA, strong frontend + API fundamentals',
    minCgpa: 7.5,
    maxBacklogs: 0,
    applicationDeadline: new Date(Date.now() + 12 * 86400000),
    jobType: 'INTERNSHIP',
    category: 'Full Stack Developer',
    originalSource: 'CareerPilot Demo Catalog',
    sourceAdapter: 'demo_catalog',
    originalApplicationUrl: 'https://example.com/careers/veridian-fullstack-intern',
    isDemo: true,
    datePosted: new Date(Date.now() - 2 * 86400000),
  },
  {
    company: 'Kinetix Enterprise Core (Demo)',
    title: 'Java Developer — Graduate Trainee',
    description:
      '[DEMO LISTING] Develop high-throughput enterprise services in Java, Spring Boot, and relational SQL databases with structured mentorship.',
    skillsRequired: ['Java', 'OOP', 'SQL', 'Joins', 'DBMS', 'REST APIs'],
    location: 'Pune, India',
    salaryOrStipend: '8.5 LPA',
    experienceRequirement: 'Fresher / Graduate Trainee',
    eligibilityCriteria: 'B.E./B.Tech All Circuit Branches, Min 6.5 CGPA',
    minCgpa: 6.5,
    maxBacklogs: 1,
    applicationDeadline: new Date(Date.now() + 21 * 86400000),
    jobType: 'GRADUATE_TRAINEE',
    category: 'Java Developer',
    originalSource: 'CareerPilot Demo Catalog',
    sourceAdapter: 'demo_catalog',
    originalApplicationUrl: 'https://example.com/careers/kinetix-java-trainee',
    isDemo: true,
    datePosted: new Date(Date.now() - 3 * 86400000),
  },
  {
    company: 'PulseGrid Analytics (Demo)',
    title: 'Junior Data Engineer',
    description:
      '[DEMO LISTING] Design ETL pipelines, optimize complex SQL joins/subqueries, and process streaming telemetry in Python and AWS.',
    skillsRequired: ['Python', 'SQL', 'Joins', 'Subqueries', 'AWS', 'DBMS'],
    location: 'Remote (India)',
    salaryOrStipend: '9.5 - 12 LPA',
    experienceRequirement: '0-2 years',
    eligibilityCriteria: 'Min 7.0 CGPA, strong SQL and Python proficiency',
    minCgpa: 7.0,
    maxBacklogs: 0,
    applicationDeadline: new Date(Date.now() + 15 * 86400000),
    jobType: 'FULL_TIME',
    category: 'Data Engineer',
    originalSource: 'CareerPilot Demo Catalog',
    sourceAdapter: 'demo_catalog',
    originalApplicationUrl: 'https://example.com/careers/pulsegrid-data-engineer',
    isDemo: true,
    datePosted: new Date(Date.now() - 4 * 86400000),
  },
  {
    company: 'StratosInfra Labs (Demo)',
    title: 'Cloud & DevOps Engineer',
    description:
      '[DEMO LISTING] Automate CI/CD pipelines, containerize services with Docker and Kubernetes, and manage AWS infrastructure as code.',
    skillsRequired: ['AWS', 'Docker', 'Kubernetes', 'CI/CD', 'Operating Systems', 'Computer Networks'],
    location: 'Bengaluru, India',
    salaryOrStipend: '11 LPA',
    experienceRequirement: '0-1 years',
    eligibilityCriteria: 'Min 6.5 CGPA, familiarity with Linux and containers',
    minCgpa: 6.5,
    maxBacklogs: 0,
    applicationDeadline: new Date(Date.now() + 25 * 86400000),
    jobType: 'FULL_TIME',
    category: 'DevOps Engineer',
    originalSource: 'CareerPilot Demo Catalog',
    sourceAdapter: 'demo_catalog',
    originalApplicationUrl: 'https://example.com/careers/stratosinfra-devops',
    isDemo: true,
    datePosted: new Date(Date.now() - 5 * 86400000),
  },
  {
    company: 'AetherScale Cloud (Demo)',
    title: 'Cloud Platform Engineering Intern',
    description:
      '[DEMO LISTING] Assist site reliability and cloud engineering teams with multi-region AWS/Azure monitoring and Python automation.',
    skillsRequired: ['AWS', 'Azure', 'Python', 'Docker', 'Computer Networks'],
    location: 'Chennai, India',
    salaryOrStipend: '35,000 / month',
    experienceRequirement: 'Internship',
    eligibilityCriteria: 'Min 7.0 CGPA, 0 active backlogs',
    minCgpa: 7.0,
    maxBacklogs: 0,
    applicationDeadline: new Date(Date.now() + 10 * 86400000),
    jobType: 'INTERNSHIP',
    category: 'Cloud Engineer',
    originalSource: 'CareerPilot Demo Catalog',
    sourceAdapter: 'demo_catalog',
    originalApplicationUrl: 'https://example.com/careers/aetherscale-cloud-intern',
    isDemo: true,
    datePosted: new Date(Date.now() - 2 * 86400000),
  },
];

export const JOB_ADAPTERS = [
  {
    adapterKey: 'demo_catalog',
    name: 'CareerPilot Demo Catalog',
    type: 'DEMO_CATALOG',
    baseUrl: '',
    attributionText: 'Clearly labeled sample listings for development & evaluation (not live vacancies).',
    requiresCredentials: false,
    isConfigured: () => true,
    fetchJobs: async () => DEMO_CATALOG_JOBS,
  },
  {
    adapterKey: 'remotive_public',
    name: 'Remotive Public Remote Jobs API',
    type: 'OFFICIAL_API',
    baseUrl: 'https://remotive.com/api/remote-jobs',
    attributionText: 'Official public Remotive API (enabled when ENABLE_PUBLIC_JOB_FEEDS=true).',
    requiresCredentials: false,
    isConfigured: () => process.env.ENABLE_PUBLIC_JOB_FEEDS === 'true',
    fetchJobs: async () => {
      if (process.env.ENABLE_PUBLIC_JOB_FEEDS !== 'true') {
        return [];
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch('https://remotive.com/api/remote-jobs?category=software-dev&limit=8', {
          signal: controller.signal,
        });
        if (!res.ok) return [];
        const json = await res.json();
        return (json.jobs || []).map((item) => ({
          company: item.company_name || 'External Company',
          title: item.title || 'Software Role',
          description: (item.description || '').replace(/<[^>]+>/g, ' ').slice(0, 600),
          skillsRequired: Array.isArray(item.tags) ? item.tags.slice(0, 8) : [],
          location: item.candidate_required_location || 'Remote',
          salaryOrStipend: item.salary || 'Listed on source',
          experienceRequirement: 'See source posting',
          eligibilityCriteria: 'Refer to original posting',
          jobType: item.job_type === 'internship' ? 'INTERNSHIP' : 'FULL_TIME',
          category: 'Software Developer',
          originalSource: 'Remotive Official API',
          sourceAdapter: 'remotive_public',
          originalApplicationUrl: item.url,
          isDemo: false,
          datePosted: item.publication_date ? new Date(item.publication_date) : new Date(),
        }));
      } catch {
        return [];
      } finally {
        clearTimeout(timeout);
      }
    },
  },
  {
    adapterKey: 'partner_feed',
    name: 'Authorized Partner Job Feed',
    type: 'PARTNER_FEED',
    baseUrl: process.env.PARTNER_JOB_API_URL || '',
    attributionText: 'Authorized partner API adapter (requires PARTNER_JOB_API_KEY).',
    requiresCredentials: true,
    isConfigured: () => Boolean(process.env.PARTNER_JOB_API_KEY && process.env.PARTNER_JOB_API_URL),
    fetchJobs: async () => {
      // Reserved for authorized partner API feeds when credentials are configured
      return [];
    },
  },
];

export async function ensureJobSourcesAndSync({ onlyIfEmpty = false } = {}) {
  if (onlyIfEmpty) {
    const count = await Job.countDocuments();
    if (count > 0) {
      const sources = await JobSource.find().sort({ name: 1 });
      return { inserted: 0, duplicatesSkipped: 0, sources };
    }
  }

  let inserted = 0;
  let duplicatesSkipped = 0;

  for (const adapter of JOB_ADAPTERS) {
    const configured = adapter.isConfigured();
    const rawJobs = configured ? await adapter.fetchJobs() : [];

    let adapterInserted = 0;
    for (const item of rawJobs) {
      const dedupeKey = computeDedupeKey({
        company: item.company,
        title: item.title,
        location: item.location,
      });

      const exists = await Job.exists({ dedupeKey });
      if (exists) {
        duplicatesSkipped += 1;
        continue;
      }

      await Job.create({
        ...item,
        dedupeKey,
      });
      inserted += 1;
      adapterInserted += 1;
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
        isConfigured: configured,
        isEnabled: true,
        lastSyncedAt: new Date(),
        lastSyncCount: adapterInserted,
      },
      { upsert: true, new: true }
    );
  }

  const sources = await JobSource.find().sort({ name: 1 });
  return { inserted, duplicatesSkipped, sources };
}

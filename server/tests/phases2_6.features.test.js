import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import Application from '../src/models/Application.js';
import AuditLog from '../src/models/AuditLog.js';
import DriveRegistration from '../src/models/DriveRegistration.js';
import Institution from '../src/models/Institution.js';
import Interview from '../src/models/Interview.js';
import InterviewFeedback from '../src/models/InterviewFeedback.js';
import Job from '../src/models/Job.js';
import JobSource from '../src/models/JobSource.js';
import Notification from '../src/models/Notification.js';
import PreparationLog from '../src/models/PreparationLog.js';
import RecruitmentDrive from '../src/models/RecruitmentDrive.js';
import Skill from '../src/models/Skill.js';
import StudentProfile from '../src/models/StudentProfile.js';
import StudyPlan from '../src/models/StudyPlan.js';
import User from '../src/models/User.js';

describe('Phases 2–6 — Jobs, Applications, Prep, AI Fallback, Readiness, Eligibility & Isolation', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await connectDB();
  }, 60000);

  afterAll(async () => {
    await disconnectDB();
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Institution.deleteMany({}),
      StudentProfile.deleteMany({}),
      AuditLog.deleteMany({}),
      Job.deleteMany({}),
      JobSource.deleteMany({}),
      Application.deleteMany({}),
      Skill.deleteMany({}),
      PreparationLog.deleteMany({}),
      Interview.deleteMany({}),
      InterviewFeedback.deleteMany({}),
      StudyPlan.deleteMany({}),
      RecruitmentDrive.deleteMany({}),
      DriveRegistration.deleteMany({}),
      Notification.deleteMany({}),
    ]);
  });

  it('deduplicates manual and synced job listings', async () => {
    const stu = await request(app).post('/api/auth/register/student').send({
      name: 'Job Tester',
      email: 'jobtester@example.com',
      password: 'Password123!',
    });
    const token = stu.body.data.token;

    const first = await request(app)
      .post('/api/jobs/manual')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'Acme Corp',
        title: 'Backend Engineer',
        description: 'Build reliable backend REST APIs in Node.js and MongoDB.',
        location: 'Bengaluru',
        originalApplicationUrl: 'https://acme.example.com/jobs/1',
      });
    expect(first.status).toBe(201);
    expect(first.body.data.deduplicated).toBe(false);

    const dup = await request(app)
      .post('/api/jobs/manual')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'acme corp!',
        title: 'Backend   Engineer',
        description: 'Duplicate entry check',
        location: 'bengaluru',
        originalApplicationUrl: 'https://acme.example.com/jobs/1?ref=mirror',
      });
    expect(dup.status).toBe(200);
    expect(dup.body.data.deduplicated).toBe(true);
  });

  it('handles Application CRUD, duplicate active prevention, reapplication, and student isolation', async () => {
    const stuA = await request(app).post('/api/auth/register/student').send({
      name: 'Student A',
      email: 'stua@example.com',
      password: 'Password123!',
    });
    const stuB = await request(app).post('/api/auth/register/student').send({
      name: 'Student B',
      email: 'stub@example.com',
      password: 'Password123!',
    });
    const tokenA = stuA.body.data.token;
    const tokenB = stuB.body.data.token;

    const jobsRes = await request(app).get('/api/jobs').set('Authorization', `Bearer ${tokenA}`);
    const jobId = jobsRes.body.data.jobs[0]._id;

    // Create active application
    const appRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        jobId,
        company: 'NimbusCloud Systems (Demo)',
        role: 'Software Developer',
        status: 'APPLIED',
      });
    expect(appRes.status).toBe(201);
    const appId = appRes.body.data.application._id;

    // Prevent duplicate active application for same student + job
    const dupApp = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        jobId,
        company: 'NimbusCloud Systems (Demo)',
        role: 'Software Developer',
        status: 'SAVED',
      });
    expect(dupApp.status).toBe(409);

    // Student B cannot modify or delete Student A's application
    const crossUpdate = await request(app)
      .patch(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ status: 'OFFER_RECEIVED' });
    expect(crossUpdate.status).toBe(404);

    // Rejecting allows legitimate reapplication later
    await request(app)
      .patch(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'REJECTED', rejectionReason: 'Failed SQL round' });

    const reapply = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        jobId,
        company: 'NimbusCloud Systems (Demo)',
        role: 'Software Developer',
        status: 'APPLIED',
      });
    expect(reapply.status).toBe(201);
  });

  it('tracks independent skill prep & confidence, analytics, insufficient readiness, and AI rule-based fallbacks', async () => {
    const stu = await request(app).post('/api/auth/register/student').send({
      name: 'Prep Student',
      email: 'prep@example.com',
      password: 'Password123!',
    });
    const token = stu.body.data.token;

    // Initially readiness reports insufficientData: true
    const initialReadiness = await request(app)
      .get('/api/analytics/readiness')
      .set('Authorization', `Bearer ${token}`);
    expect(initialReadiness.status).toBe(200);
    expect(initialReadiness.body.data.readiness.sufficientData).toBe(false);
    expect(initialReadiness.body.data.readiness.overallScore).toBeNull();

    // Load starter catalog & update 3 skills independently
    const skillsRes = await request(app).get('/api/skills').set('Authorization', `Bearer ${token}`);
    const skills = skillsRes.body.data.skills;
    const sqlSkill = skills.find((s) => s.name === 'SQL');
    const arraysSkill = skills.find((s) => s.name === 'Arrays');
    const quantSkill = skills.find((s) => s.name === 'Quantitative');

    await request(app)
      .post('/api/preparation/logs')
      .set('Authorization', `Bearer ${token}`)
      .send({
        skillId: sqlSkill._id,
        durationMinutes: 60,
        questionsAttempted: 10,
        correctAnswers: 5,
        problemsSolved: 4,
        preparationPercentageAfter: 75,
        confidenceScoreAfter: 2,
      });

    await request(app)
      .patch(`/api/skills/${arraysSkill._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ preparationPercentage: 80, confidenceScore: 4 });

    await request(app)
      .patch(`/api/skills/${quantSkill._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ preparationPercentage: 65, confidenceScore: 3 });

    const prepAnalytics = await request(app)
      .get('/api/preparation/analytics')
      .set('Authorization', `Bearer ${token}`);
    expect(prepAnalytics.status).toBe(200);
    expect(prepAnalytics.body.data.confidenceGaps.some((g) => g.name === 'SQL')).toBe(true);

    // Readiness now unlocks
    const readyRes = await request(app)
      .get('/api/analytics/readiness')
      .set('Authorization', `Bearer ${token}`);
    expect(readyRes.body.data.readiness.sufficientData).toBe(true);
    expect(readyRes.body.data.readiness.overallScore).toBeGreaterThan(0);

    // AI fallback works cleanly without GEMINI_API_KEY
    const planRes = await request(app)
      .post('/api/ai/study-plan')
      .set('Authorization', `Bearer ${token}`)
      .send({ targetRole: 'Backend Developer' });
    expect(planRes.status).toBe(201);
    expect(planRes.body.data.plan.source).toBe('RULE_BASED');
    expect(planRes.body.data.plan.dailyTasks.length).toBeGreaterThan(0);

    const compareRes = await request(app)
      .post('/api/ai/resume-jd-compare')
      .set('Authorization', `Bearer ${token}`)
      .send({
        resumeSummaryText: 'Built REST APIs using Node.js and SQL.',
        jobDescription: 'Looking for SQL, Node.js, and Docker skills.',
      });
    expect(compareRes.status).toBe(200);
    expect(compareRes.body.data.comparison.matchedKeywords).toContain('SQL');
    expect(compareRes.body.data.comparison.missingKeywords).toContain('Docker');
  });

  it('validates recruitment drive eligibility and prevents duplicate registrations', async () => {
    const inst = await request(app).post('/api/auth/register/institution').send({
      adminName: 'Admin',
      adminEmail: 'admin@college.edu',
      password: 'Password123!',
      institutionName: 'College One',
      institutionCode: 'CONE',
    });
    const adminToken = inst.body.data.token;
    const inviteCode = inst.body.data.institution.inviteCode;

    // Create officer
    await request(app)
      .post('/api/admin/officers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Officer', email: 'officer@college.edu', password: 'Password123!' });
    const officerLogin = await request(app).post('/api/auth/login').send({
      email: 'officer@college.edu',
      password: 'Password123!',
    });
    const officerToken = officerLogin.body.data.token;

    // Create drive requiring >= 8.0 CGPA and 0 backlogs
    const driveRes = await request(app)
      .post('/api/drives')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({
        companyName: 'CloudNine Tech',
        jobRole: 'SDE 1',
        packageDetails: '12 LPA',
        minCgpa: 8.0,
        maxBacklogsAllowed: 0,
        eligibleDepartments: ['Computer Science & Engineering'],
        eligibleBatches: [2027],
        registrationDeadline: new Date(Date.now() + 5 * 86400000).toISOString(),
        driveDate: new Date(Date.now() + 10 * 86400000).toISOString(),
      });
    expect(driveRes.status).toBe(201);
    const driveId = driveRes.body.data.drive._id;

    // Eligible student
    const stuGood = await request(app).post('/api/auth/register/student').send({
      name: 'Good Student',
      email: 'good@college.edu',
      password: 'Password123!',
      inviteCode,
      department: 'Computer Science & Engineering',
      graduationYear: 2027,
    });
    const goodToken = stuGood.body.data.token;
    await request(app)
      .put('/api/students/me/profile')
      .set('Authorization', `Bearer ${goodToken}`)
      .send({ cgpa: 8.5, activeBacklogs: 0 });

    const regOk = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${goodToken}`)
      .send({ driveId });
    expect(regOk.status).toBe(201);

    // Prevent duplicate registration
    const regDup = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${goodToken}`)
      .send({ driveId });
    expect(regDup.status).toBe(409);

    // Ineligible student (low CGPA + backlog)
    const stuLow = await request(app).post('/api/auth/register/student').send({
      name: 'Low Student',
      email: 'low@college.edu',
      password: 'Password123!',
      inviteCode,
      department: 'Computer Science & Engineering',
      graduationYear: 2027,
    });
    const lowToken = stuLow.body.data.token;
    await request(app)
      .put('/api/students/me/profile')
      .set('Authorization', `Bearer ${lowToken}`)
      .send({ cgpa: 6.8, activeBacklogs: 1 });

    const regBlocked = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${lowToken}`)
      .send({ driveId });
    expect(regBlocked.status).toBe(400);
    expect(regBlocked.body.code).toBe('INELIGIBLE_FOR_DRIVE');
  });
});

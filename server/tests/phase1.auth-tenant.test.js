import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import AuditLog from '../src/models/AuditLog.js';
import Institution from '../src/models/Institution.js';
import StudentProfile from '../src/models/StudentProfile.js';
import User from '../src/models/User.js';

describe('Phase 1 — Auth, Role Permissions, Tenant Isolation & Student Profile', () => {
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
    ]);
  });

  it('serves health check endpoint', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database).toBe('connected');
  });

  it('registers independent student, updates profile, and joins institution via invite code', async () => {
    // Create an institution first
    const instRes = await request(app).post('/api/auth/register/institution').send({
      adminName: 'Dr. Meera Iyer',
      adminEmail: 'meera@nitdemo.edu',
      password: 'Password123!',
      institutionName: 'NIT Demo',
      institutionCode: 'NITD',
      location: 'Surathkal',
    });
    expect(instRes.status).toBe(201);
    const inviteCode = instRes.body.data.institution.inviteCode;
    expect(inviteCode).toBeTruthy();

    // Independent student registration
    const stuRes = await request(app).post('/api/auth/register/student').send({
      name: 'Arjun Verma',
      email: 'arjun@example.com',
      password: 'Password123!',
    });
    expect(stuRes.status).toBe(201);
    expect(stuRes.body.data.user.role).toBe('STUDENT');
    expect(stuRes.body.data.user.institutionId).toBeNull();
    const studentToken = stuRes.body.data.token;

    // Update student profile
    const updateRes = await request(app)
      .put('/api/students/me/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        headline: 'Full Stack Developer Intern Candidate',
        department: 'Computer Science & Engineering',
        graduationYear: 2027,
        cgpa: 8.9,
        activeBacklogs: 0,
        location: 'Bengaluru',
        targetRoles: ['Software Developer', 'Full Stack Developer'],
        links: { github: 'https://github.com/arjun-demo' },
        consent: { shareSkillAnalyticsWithOfficer: true, shareInterviewFeedbackWithOfficer: false },
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.profile.cgpa).toBe(8.9);
    expect(updateRes.body.data.completeness.percentage).toBeGreaterThanOrEqual(75);

    // Join institution later using invite code
    const joinRes = await request(app)
      .post('/api/students/me/join-institution')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ inviteCode, rollNumber: '23CS101' });

    expect(joinRes.status).toBe(200);
    expect(joinRes.body.data.profile.mode).toBe('INSTITUTION');
    expect(joinRes.body.data.user.institutionId).toBe(instRes.body.data.institution._id);
  });

  it('rejects invalid invitation codes during student registration', async () => {
    const res = await request(app).post('/api/auth/register/student').send({
      name: 'Fake Invite',
      email: 'fake@example.com',
      password: 'Password123!',
      inviteCode: 'NOPE-9999',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('INVALID_INVITE_CODE');
  });

  it('enforces role permissions and multi-institution tenant isolation', async () => {
    // Institution A
    const instA = await request(app).post('/api/auth/register/institution').send({
      adminName: 'Admin A',
      adminEmail: 'admina@insta.edu',
      password: 'Password123!',
      institutionName: 'Institute Alpha',
      institutionCode: 'ALPHA',
    });
    const adminAToken = instA.body.data.token;
    const inviteA = instA.body.data.institution.inviteCode;

    // Institution B
    const instB = await request(app).post('/api/auth/register/institution').send({
      adminName: 'Admin B',
      adminEmail: 'adminb@instb.edu',
      password: 'Password123!',
      institutionName: 'Institute Beta',
      institutionCode: 'BETA',
    });
    const adminBToken = instB.body.data.token;

    // Admin A creates Officer A
    const officerARes = await request(app)
      .post('/api/admin/officers')
      .set('Authorization', `Bearer ${adminAToken}`)
      .send({
        name: 'Officer Alpha',
        email: 'officera@insta.edu',
        password: 'Password123!',
      });
    expect(officerARes.status).toBe(201);
    const officerAId = officerARes.body.data.officer.id;

    // Login as Officer A
    const officerALogin = await request(app).post('/api/auth/login').send({
      email: 'officera@insta.edu',
      password: 'Password123!',
    });
    const officerAToken = officerALogin.body.data.token;

    // Student registers into Institution A
    const studentARes = await request(app).post('/api/auth/register/student').send({
      name: 'Student Alpha',
      email: 'studenta@insta.edu',
      password: 'Password123!',
      inviteCode: inviteA,
      department: 'Computer Science & Engineering',
      graduationYear: 2027,
    });
    const studentAToken = studentARes.body.data.token;

    // Role checks: Student cannot hit admin or officer routes
    const studentToAdmin = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${studentAToken}`);
    expect(studentToAdmin.status).toBe(403);

    const studentToOfficer = await request(app)
      .get('/api/officer/summary')
      .set('Authorization', `Bearer ${studentAToken}`);
    expect(studentToOfficer.status).toBe(403);

    // Role checks: Officer cannot hit admin-only routes
    const officerToAdmin = await request(app)
      .get('/api/admin/officers')
      .set('Authorization', `Bearer ${officerAToken}`);
    expect(officerToAdmin.status).toBe(403);

    // Tenant isolation: Admin B cannot list or modify Officer A
    const adminBListOfficers = await request(app)
      .get('/api/admin/officers')
      .set('Authorization', `Bearer ${adminBToken}`);
    expect(adminBListOfficers.status).toBe(200);
    expect(adminBListOfficers.body.data.officers).toHaveLength(0);

    const adminBPatchOfficerA = await request(app)
      .patch(`/api/admin/officers/${officerAId}`)
      .set('Authorization', `Bearer ${adminBToken}`)
      .send({ isActive: false });
    expect(adminBPatchOfficerA.status).toBe(404);

    // Tenant isolation: Officer A sees Student Alpha; Admin B's officer summary sees 0 students
    const officerASummary = await request(app)
      .get('/api/officer/summary')
      .set('Authorization', `Bearer ${officerAToken}`);
    expect(officerASummary.status).toBe(200);
    expect(officerASummary.body.data.summary.totalStudents).toBe(1);
    expect(officerASummary.body.data.recentStudents[0].email).toBe('studenta@insta.edu');

    const adminBOfficerView = await request(app)
      .get('/api/officer/summary')
      .set('Authorization', `Bearer ${adminBToken}`);
    expect(adminBOfficerView.status).toBe(200);
    expect(adminBOfficerView.body.data.summary.totalStudents).toBe(0);
  });

  it('supports forgot-password and reset-password workflow', async () => {
    await request(app).post('/api/auth/register/student').send({
      name: 'Reset User',
      email: 'reset@example.com',
      password: 'OldPassword123!',
    });

    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'reset@example.com' });
    expect(forgotRes.status).toBe(200);
    const devResetToken = forgotRes.body.data?.devResetToken;
    expect(devResetToken).toBeTruthy();

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      token: devResetToken,
      newPassword: 'NewPassword456!',
    });
    expect(resetRes.status).toBe(200);

    const oldLogin = await request(app).post('/api/auth/login').send({
      email: 'reset@example.com',
      password: 'OldPassword123!',
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/auth/login').send({
      email: 'reset@example.com',
      password: 'NewPassword456!',
    });
    expect(newLogin.status).toBe(200);
  });
});

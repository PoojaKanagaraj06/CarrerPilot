import { fileURLToPath } from 'url';
import { connectDB, disconnectDB } from '../config/db.js';
import Application from '../models/Application.js';
import AuditLog from '../models/AuditLog.js';
import Institution from '../models/Institution.js';
import Interview from '../models/Interview.js';
import PreparationLog from '../models/PreparationLog.js';
import RecruitmentDrive from '../models/RecruitmentDrive.js';
import Skill from '../models/Skill.js';
import StudentProfile from '../models/StudentProfile.js';
import User from '../models/User.js';
import { hashPassword } from '../services/authService.js';
import { ensureJobSourcesAndSync } from '../services/jobAdapters.js';
import { ensureDefaultSkills } from '../services/skillService.js';
import { AUDIT_ACTIONS, ROLES, STUDENT_MODES } from '../utils/constants.js';

export async function seedDevelopmentIfEmpty() {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    return { seeded: false };
  }

  const demoPasswordHash = await hashPassword('CareerPilot@123');

  const inst1 = await Institution.create({
    name: 'TechVista Institute of Technology',
    code: 'TVIT',
    inviteCode: 'TVIT-DEMO26',
    domain: 'techvista.edu',
    location: 'Bengaluru, India',
    website: 'https://techvista.example.edu',
    description: 'Premier engineering institution focused on software and cloud placements.',
    departments: [
      'Computer Science & Engineering',
      'Information Technology',
      'Data Science & AI',
      'Electronics & Communication',
    ],
    graduationBatches: [2026, 2027, 2028],
  });

  const admin1 = await User.create({
    name: 'Dr. Kavita Rao',
    email: 'admin@techvista.edu',
    passwordHash: demoPasswordHash,
    role: ROLES.INSTITUTION_ADMIN,
    institutionId: inst1._id,
  });
  inst1.createdBy = admin1._id;
  await inst1.save();

  const officer1 = await User.create({
    name: 'Rohan Kulkarni',
    email: 'officer@techvista.edu',
    passwordHash: demoPasswordHash,
    role: ROLES.PLACEMENT_OFFICER,
    institutionId: inst1._id,
    createdBy: admin1._id,
  });

  const campusStudent = await User.create({
    name: 'Ananya Sharma',
    email: 'ananya.student@techvista.edu',
    passwordHash: demoPasswordHash,
    role: ROLES.STUDENT,
    institutionId: inst1._id,
  });

  await StudentProfile.create({
    userId: campusStudent._id,
    institutionId: inst1._id,
    mode: STUDENT_MODES.INSTITUTION,
    department: 'Computer Science & Engineering',
    graduationYear: 2027,
    rollNumber: 'TVIT23CS042',
    cgpa: 8.65,
    activeBacklogs: 0,
    location: 'Bengaluru, India',
    headline: 'Final-year CSE student targeting Backend & Full Stack roles',
    targetRoles: ['Software Developer', 'Full Stack Developer'],
    preferredLocations: ['Bengaluru', 'Hyderabad', 'Remote'],
    links: {
      github: 'https://github.com/ananya-demo',
      linkedin: 'https://linkedin.com/in/ananya-demo',
    },
    resume: {
      fileName: 'Ananya_Sharma_Resume_v2.pdf',
      fileUrl: 'https://example.com/resumes/ananya-v2.pdf',
      versionLabel: 'v2.0',
      updatedAt: new Date(),
    },
  });

  const soloStudent = await User.create({
    name: 'Vikram Nair',
    email: 'vikram.indie@example.com',
    passwordHash: demoPasswordHash,
    role: ROLES.STUDENT,
    institutionId: null,
  });

  await StudentProfile.create({
    userId: soloStudent._id,
    institutionId: null,
    mode: STUDENT_MODES.INDEPENDENT,
    department: 'Information Technology',
    graduationYear: 2026,
    cgpa: 8.1,
    activeBacklogs: 0,
    location: 'Pune, India',
    headline: 'Aspiring Cloud & DevOps Engineer',
    targetRoles: ['Cloud Engineer', 'DevOps Engineer'],
    preferredLocations: ['Pune', 'Bengaluru'],
  });

  await AuditLog.insertMany([
    {
      institutionId: inst1._id,
      actorId: admin1._id,
      actorRole: ROLES.INSTITUTION_ADMIN,
      action: AUDIT_ACTIONS.INSTITUTION_CREATED,
      targetType: 'Institution',
      targetId: String(inst1._id),
      summary: 'Seeded demo institution TechVista Institute of Technology (TVIT)',
    },
    {
      institutionId: inst1._id,
      actorId: admin1._id,
      actorRole: ROLES.INSTITUTION_ADMIN,
      action: AUDIT_ACTIONS.OFFICER_CREATED,
      targetType: 'User',
      targetId: String(officer1._id),
      summary: 'Seeded demo placement officer Rohan Kulkarni',
    },
  ]);

  // Seed Demo Jobs
  await ensureJobSourcesAndSync({ onlyIfEmpty: false });

  // Seed Campus Student Skills, Prep Logs, Applications, and Interviews
  await ensureDefaultSkills(campusStudent._id);
  const skillUpdates = [
    { name: 'SQL', prep: 75, conf: 2, att: 20, corr: 12, solved: 10, mins: 180 },
    { name: 'Joins', prep: 70, conf: 2, att: 15, corr: 7, solved: 8, mins: 120 },
    { name: 'Arrays', prep: 82, conf: 4, att: 40, corr: 34, solved: 28, mins: 300 },
    { name: 'React', prep: 78, conf: 4, att: 18, corr: 15, solved: 6, mins: 240 },
    { name: 'Node.js', prep: 72, conf: 3, att: 15, corr: 11, solved: 5, mins: 200 },
    { name: 'Quantitative', prep: 55, conf: 3, att: 25, corr: 17, solved: 25, mins: 150 },
    { name: 'Technical Explanation', prep: 65, conf: 3, att: 10, corr: 8, solved: 4, mins: 90 },
  ];

  for (const item of skillUpdates) {
    const skill = await Skill.findOne({ userId: campusStudent._id, name: item.name });
    if (skill) {
      skill.preparationPercentage = item.prep;
      skill.confidenceScore = item.conf;
      skill.questionsAttempted = item.att;
      skill.correctAnswers = item.corr;
      skill.problemsSolved = item.solved;
      skill.practiceDurationMinutes = item.mins;
      skill.lastPracticedAt = new Date(Date.now() - 86400000);
      await skill.save();

      await PreparationLog.create({
        userId: campusStudent._id,
        skillId: skill._id,
        skillName: skill.name,
        category: skill.category,
        date: new Date(Date.now() - Math.floor(Math.random() * 5) * 86400000),
        durationMinutes: 60,
        questionsAttempted: 10,
        correctAnswers: Math.round((item.corr / item.att) * 10),
        problemsSolved: 4,
        preparationPercentageAfter: item.prep,
        confidenceScoreAfter: item.conf,
        notes: `Demo practice session for ${item.name}`,
      });
    }
  }

  const app1 = await Application.create({
    studentId: campusStudent._id,
    institutionId: inst1._id,
    company: 'NimbusCloud Systems (Demo)',
    role: 'Software Developer — Backend Services',
    originalJobUrl: 'https://example.com/careers/nimbuscloud-backend-sde',
    sourcePlatform: 'CareerPilot Demo Catalog',
    status: 'INTERVIEW',
    appliedDate: new Date(Date.now() - 6 * 86400000),
    salaryPackage: '12 LPA',
    nextFollowUpDate: new Date(Date.now() + 2 * 86400000),
    interviewRounds: [
      {
        roundName: 'Technical Round 1 (SQL & Backend)',
        scheduledAt: new Date(Date.now() + 3 * 86400000),
        status: 'SCHEDULED',
        notes: 'Focus on SQL joins, indexing, and Node.js event loop.',
      },
    ],
  });

  await Application.create({
    studentId: campusStudent._id,
    institutionId: inst1._id,
    company: 'Veridian FinTech (Demo)',
    role: 'Full Stack Developer Intern',
    originalJobUrl: 'https://example.com/careers/veridian-fullstack-intern',
    sourcePlatform: 'CareerPilot Demo Catalog',
    status: 'ASSESSMENT',
    appliedDate: new Date(Date.now() - 3 * 86400000),
    salaryPackage: '45,000 / month',
  });

  await Interview.create({
    studentId: campusStudent._id,
    institutionId: inst1._id,
    applicationId: app1._id,
    company: app1.company,
    role: app1.role,
    interviewRound: 'Screening Technical Call',
    interviewDate: new Date(Date.now() - 2 * 86400000),
    questionsAsked: [
      'Explain difference between INNER JOIN and LEFT JOIN with NULL filtering',
      'How does Node.js handle async I/O?',
    ],
    questionsAnsweredCorrectly: ['How does Node.js handle async I/O?'],
    questionsAnsweredIncorrectly: ['Write a multi-table LEFT JOIN query excluding matched rows'],
    technicalTopics: ['Joins', 'SQL', 'Node.js'],
    codingQuestions: ['Two Sum variant on sorted stream'],
    communicationPerformance: 4,
    confidenceLevel: 2,
    interviewDifficulty: 'MEDIUM',
    result: 'ON_HOLD',
    personalReflections: 'Need stronger fluency writing SQL multi-joins without hesitation.',
  });

  await RecruitmentDrive.create({
    institutionId: inst1._id,
    createdBy: officer1._id,
    companyName: 'Orion Cloud Labs (Demo Drive)',
    companyDescription: 'Campus recruitment drive for 2027 Software Engineer Trainee batch.',
    jobRole: 'Associate Software Engineer',
    jobType: 'FULL_TIME',
    packageDetails: '10.5 LPA CTC',
    location: 'Bengaluru',
    eligibilityCriteria: 'B.E./B.Tech CSE, IT, Data Science; Min 7.5 CGPA; 0 active backlogs',
    minCgpa: 7.5,
    maxBacklogsAllowed: 0,
    eligibleDepartments: ['Computer Science & Engineering', 'Information Technology', 'Data Science & AI'],
    eligibleBatches: [2027],
    registrationDeadline: new Date(Date.now() + 6 * 86400000),
    driveDate: new Date(Date.now() + 14 * 86400000),
    status: 'OPEN',
  });

  console.info('[seed] Seeded complete Phase 1–6 development demo data (password: CareerPilot@123)');
  return { seeded: true };
}

const isDirectRun = process.argv[1] === fileURLToPath(import.meta.url);
if (isDirectRun) {
  connectDB()
    .then(() => seedDevelopmentIfEmpty())
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

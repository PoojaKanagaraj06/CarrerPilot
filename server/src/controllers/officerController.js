import Application from '../models/Application.js';
import DriveRegistration from '../models/DriveRegistration.js';
import Institution from '../models/Institution.js';
import RecruitmentDrive from '../models/RecruitmentDrive.js';
import Skill from '../models/Skill.js';
import StudentProfile from '../models/StudentProfile.js';
import User from '../models/User.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { normalizeApplicationSources } from '../services/applicationSources.js';
import { ROLES } from '../utils/constants.js';

export async function getOfficerWorkspaceSummary(req, res, next) {
  try {
    const institutionId = req.user.institutionId;
    const [institution, totalStudents, profiles, activeDrivesCount, totalRegistrations] =
      await Promise.all([
        Institution.findById(institutionId),
        User.countDocuments({ institutionId, role: ROLES.STUDENT, isActive: true }),
        StudentProfile.find({ institutionId })
          .populate('userId', 'name email isActive createdAt')
          .sort({ updatedAt: -1 })
          .limit(20),
        RecruitmentDrive.countDocuments({ institutionId, isArchived: false, status: 'OPEN' }),
        DriveRegistration.countDocuments({ institutionId }),
      ]);

    if (!institution) {
      throw new AppError('Institution not found.', 404, 'INSTITUTION_NOT_FOUND');
    }

    const students = profiles
      .filter((p) => p.userId && p.userId.isActive)
      .map((p) => ({
        id: p.userId._id,
        name: p.userId.name,
        email: p.userId.email,
        department: p.department || 'Not specified',
        graduationYear: p.graduationYear,
        cgpa: p.cgpa,
        activeBacklogs: p.activeBacklogs,
        completeness: p.computeCompleteness().percentage,
      }));

    return sendSuccess(res, {
      data: {
        institution,
        summary: {
          totalStudents,
          profiledStudents: profiles.length,
          departmentsCount: institution.departments.length,
          activeDrivesCount,
          totalRegistrations,
        },
        recentStudents: students,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listOfficerStudents(req, res, next) {
  try {
    const institutionId = req.user.institutionId;
    const {
      search = '',
      department = '',
      graduationYear = '',
      eligibleOnly = 'false',
      minCgpa = '',
      maxBacklogs = '',
    } = req.query;

    const institution = await Institution.findById(institutionId);
    if (!institution) {
      throw new AppError('Institution not found.', 404, 'INSTITUTION_NOT_FOUND');
    }

    const profileFilter = { institutionId };
    if (department) profileFilter.department = department;
    if (graduationYear) profileFilter.graduationYear = Number(graduationYear);

    const effectiveMinCgpa = minCgpa !== '' ? Number(minCgpa) : eligibleOnly === 'true' ? 6.0 : null;
    const effectiveMaxBacklogs =
      maxBacklogs !== '' ? Number(maxBacklogs) : eligibleOnly === 'true' ? 0 : null;

    if (effectiveMinCgpa !== null) {
      profileFilter.cgpa = { $gte: effectiveMinCgpa };
    }
    if (effectiveMaxBacklogs !== null) {
      profileFilter.activeBacklogs = { $lte: effectiveMaxBacklogs };
    }

    const profiles = await StudentProfile.find(profileFilter)
      .populate('userId', 'name email isActive')
      .lean();

    const activeProfiles = profiles.filter((p) => p.userId && p.userId.isActive);
    const filtered = search.trim()
      ? activeProfiles.filter((p) => {
          const q = search.trim().toLowerCase();
          return (
            p.userId.name.toLowerCase().includes(q) ||
            p.userId.email.toLowerCase().includes(q) ||
            (p.rollNumber || '').toLowerCase().includes(q)
          );
        })
      : activeProfiles;

    const studentIds = filtered.map((p) => p.userId._id);
    const [storedApplications, skills] = await Promise.all([
      Application.find({ studentId: { $in: studentIds } }).lean(),
      institution.permissions?.allowOfficerSkillView
        ? Skill.find({ userId: { $in: studentIds } }).lean()
        : Promise.resolve([]),
    ]);
    const applications = normalizeApplicationSources(storedApplications);

    const appCountMap = new Map();
    const offerCountMap = new Map();
    for (const a of applications) {
      const key = String(a.studentId);
      appCountMap.set(key, (appCountMap.get(key) || 0) + 1);
      if (a.status === 'OFFER_RECEIVED') {
        offerCountMap.set(key, (offerCountMap.get(key) || 0) + 1);
      }
    }

    const skillMap = new Map();
    for (const s of skills) {
      if (s.preparationPercentage === 0 && s.questionsAttempted === 0) continue;
      const key = String(s.userId);
      if (!skillMap.has(key)) skillMap.set(key, []);
      skillMap.get(key).push(s.preparationPercentage);
    }

    const students = filtered.map((p) => {
      const uid = String(p.userId._id);
      const canShareSkill =
        institution.permissions?.allowOfficerSkillView &&
        p.consent?.shareSkillAnalyticsWithOfficer !== false;
      const userSkills = canShareSkill ? skillMap.get(uid) || [] : null;
      const avgSkillPrep =
        userSkills && userSkills.length
          ? Math.round(userSkills.reduce((a, b) => a + b, 0) / userSkills.length)
          : null;

      return {
        id: p.userId._id,
        name: p.userId.name,
        email: p.userId.email,
        rollNumber: p.rollNumber || '—',
        department: p.department || 'Unassigned',
        graduationYear: p.graduationYear,
        cgpa: p.cgpa,
        activeBacklogs: p.activeBacklogs ?? 0,
        applicationsCount: appCountMap.get(uid) || 0,
        offersCount: offerCountMap.get(uid) || 0,
        avgSkillPrep,
        consentSkillView: p.consent?.shareSkillAnalyticsWithOfficer !== false,
      };
    });

    return sendSuccess(res, {
      data: {
        students,
        allowOfficerSkillView: institution.permissions?.allowOfficerSkillView ?? true,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPlacementAnalytics(req, res, next) {
  try {
    const institutionId = req.user.institutionId;

    const [profiles, drives, registrations, storedApplications] = await Promise.all([
      StudentProfile.find({ institutionId }).populate('userId', 'name isActive').lean(),
      RecruitmentDrive.find({ institutionId, isArchived: false }).lean(),
      DriveRegistration.find({ institutionId }).lean(),
      Application.find({ institutionId }).lean(),
    ]);
    const applications = normalizeApplicationSources(storedApplications);

    const activeProfiles = profiles.filter((p) => p.userId && p.userId.isActive);
    const totalStudents = activeProfiles.length;
    const eligibleStudents = activeProfiles.filter(
      (p) => (p.cgpa ?? 0) >= 6.0 && (p.activeBacklogs ?? 0) === 0
    ).length;

    const registeredStudentIds = new Set(registrations.map((r) => String(r.studentId)));
    const placedFromDrives = new Set(
      registrations.filter((r) => r.status === 'SELECTED').map((r) => String(r.studentId))
    );
    const placedFromApps = new Set(
      applications.filter((a) => a.status === 'OFFER_RECEIVED').map((a) => String(a.studentId))
    );
    const placedStudentIds = new Set([...placedFromDrives, ...placedFromApps]);
    const seekingStudents = Math.max(0, totalStudents - placedStudentIds.size);

    // Department-wise stats
    const deptMap = new Map();
    for (const p of activeProfiles) {
      const dept = p.department || 'Unassigned';
      if (!deptMap.has(dept)) {
        deptMap.set(dept, { department: dept, students: 0, placed: 0, cgpaSum: 0, cgpaCount: 0 });
      }
      const bucket = deptMap.get(dept);
      bucket.students += 1;
      if (placedStudentIds.has(String(p.userId._id))) {
        bucket.placed += 1;
      }
      if (p.cgpa !== null && p.cgpa !== undefined) {
        bucket.cgpaSum += p.cgpa;
        bucket.cgpaCount += 1;
      }
    }

    const departmentStats = Array.from(deptMap.values()).map((d) => ({
      department: d.department,
      students: d.students,
      placed: d.placed,
      avgCgpa: d.cgpaCount ? Number((d.cgpaSum / d.cgpaCount).toFixed(2)) : 0,
    }));

    // Company-wise stats across drives & applications
    const companyMap = new Map();
    for (const d of drives) {
      const regCount = registrations.filter((r) => String(r.driveId) === String(d._id)).length;
      const selectedCount = registrations.filter(
        (r) => String(r.driveId) === String(d._id) && r.status === 'SELECTED'
      ).length;
      companyMap.set(d.companyName, {
        company: d.companyName,
        drives: 1,
        registrations: regCount,
        selected: selectedCount,
      });
    }

    const internshipDrives = drives.filter((d) => d.jobType === 'INTERNSHIP').length;
    const fullTimeDrives = drives.filter((d) => d.jobType === 'FULL_TIME').length;

    return sendSuccess(res, {
      data: {
        summary: {
          totalStudents,
          eligibleStudents,
          registeredStudents: registeredStudentIds.size,
          placedStudents: placedStudentIds.size,
          seekingStudents,
          totalDrives: drives.length,
          internshipDrives,
          fullTimeDrives,
        },
        departmentStats,
        companyStats: Array.from(companyMap.values()),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getSkillGapReport(req, res, next) {
  try {
    const institutionId = req.user.institutionId;
    const institution = await Institution.findById(institutionId);
    if (!institution) {
      throw new AppError('Institution not found.', 404, 'INSTITUTION_NOT_FOUND');
    }

    if (!institution.permissions?.allowOfficerSkillView) {
      return sendSuccess(res, {
        data: {
          allowed: false,
          message: 'Skill analytics viewing is currently disabled by your Institution Admin.',
          commonGaps: [],
          departmentGaps: [],
        },
      });
    }

    const profiles = await StudentProfile.find({
      institutionId,
      'consent.shareSkillAnalyticsWithOfficer': { $ne: false },
    }).lean();

    const consentingIds = profiles.map((p) => p.userId);
    const deptByUser = new Map(profiles.map((p) => [String(p.userId), p.department || 'Unassigned']));

    const skills = await Skill.find({
      userId: { $in: consentingIds },
      $or: [{ preparationPercentage: { $gt: 0 } }, { questionsAttempted: { $gt: 0 } }],
    }).lean();

    const skillAgg = new Map();
    const deptAgg = new Map();

    for (const s of skills) {
      if (!skillAgg.has(s.name)) {
        skillAgg.set(s.name, { name: s.name, category: s.category, prepSum: 0, confSum: 0, count: 0 });
      }
      const item = skillAgg.get(s.name);
      item.prepSum += s.preparationPercentage;
      item.confSum += s.confidenceScore;
      item.count += 1;

      const dept = deptByUser.get(String(s.userId)) || 'Unassigned';
      const deptKey = `${dept}::${s.name}`;
      if (!deptAgg.has(deptKey)) {
        deptAgg.set(deptKey, { department: dept, skillName: s.name, prepSum: 0, count: 0 });
      }
      const dItem = deptAgg.get(deptKey);
      dItem.prepSum += s.preparationPercentage;
      dItem.count += 1;
    }

    const commonGaps = Array.from(skillAgg.values())
      .map((s) => ({
        skillName: s.name,
        category: s.category,
        avgPreparation: Math.round(s.prepSum / s.count),
        avgConfidence: Number((s.confSum / s.count).toFixed(2)),
        sampleSize: s.count,
      }))
      .sort((a, b) => a.avgPreparation - b.avgPreparation)
      .slice(0, 10);

    const departmentGaps = Array.from(deptAgg.values())
      .map((d) => ({
        department: d.department,
        skillName: d.skillName,
        avgPreparation: Math.round(d.prepSum / d.count),
        sampleSize: d.count,
      }))
      .filter((d) => d.avgPreparation < 60)
      .sort((a, b) => a.avgPreparation - b.avgPreparation)
      .slice(0, 12);

    const recommendedTrainingTopics = commonGaps
      .filter((g) => g.avgPreparation < 65)
      .slice(0, 5)
      .map((g) => ({
        topic: g.skillName,
        reason: `Average preparation across ${g.sampleSize} student(s) is ${g.avgPreparation}% (confidence ${g.avgConfidence}/5).`,
      }));

    return sendSuccess(res, {
      data: {
        allowed: true,
        consentingStudentsCount: consentingIds.length,
        commonGaps,
        departmentGaps,
        recommendedTrainingTopics,
      },
    });
  } catch (err) {
    return next(err);
  }
}

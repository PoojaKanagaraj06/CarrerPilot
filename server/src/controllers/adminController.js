import AuditLog from '../models/AuditLog.js';
import Institution from '../models/Institution.js';
import StudentProfile from '../models/StudentProfile.js';
import User from '../models/User.js';
import { generateInviteCode, recordAuditLog } from '../services/auditService.js';
import { hashPassword } from '../services/authService.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { AUDIT_ACTIONS, ROLES } from '../utils/constants.js';

export async function getAdminOverview(req, res, next) {
  try {
    const institutionId = req.user.institutionId;
    const [institution, officersCount, activeOfficersCount, studentsCount, recentLogs] =
      await Promise.all([
        Institution.findById(institutionId),
        User.countDocuments({ institutionId, role: ROLES.PLACEMENT_OFFICER }),
        User.countDocuments({ institutionId, role: ROLES.PLACEMENT_OFFICER, isActive: true }),
        User.countDocuments({ institutionId, role: ROLES.STUDENT, isActive: true }),
        AuditLog.find({ institutionId })
          .sort({ createdAt: -1 })
          .limit(6)
          .populate('actorId', 'name email role'),
      ]);

    if (!institution) {
      throw new AppError('Institution not found.', 404, 'INSTITUTION_NOT_FOUND');
    }

    const departmentBreakdown = await StudentProfile.aggregate([
      { $match: { institutionId: institution._id } },
      {
        $group: {
          _id: { $ifNull: ['$department', 'Unassigned'] },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]);

    return sendSuccess(res, {
      data: {
        institution,
        stats: {
          studentsCount,
          officersCount,
          activeOfficersCount,
          departmentsCount: institution.departments.length,
          batchesCount: institution.graduationBatches.length,
        },
        departmentBreakdown: departmentBreakdown.map((item) => ({
          department: item._id || 'Unassigned',
          count: item.count,
        })),
        recentLogs,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateInstitution(req, res, next) {
  try {
    const institution = await Institution.findById(req.user.institutionId);
    if (!institution) {
      throw new AppError('Institution not found.', 404, 'INSTITUTION_NOT_FOUND');
    }

    const fields = ['name', 'domain', 'website', 'location', 'description', 'departments', 'graduationBatches'];
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        institution[field] = req.body[field];
      }
    }

    let permissionsChanged = false;
    if (req.body.permissions) {
      institution.permissions = {
        ...institution.permissions.toObject(),
        ...req.body.permissions,
      };
      permissionsChanged = true;
    }

    await institution.save();

    await recordAuditLog({
      institutionId: institution._id,
      actor: req.user,
      action: permissionsChanged
        ? AUDIT_ACTIONS.PERMISSIONS_UPDATED
        : AUDIT_ACTIONS.INSTITUTION_UPDATED,
      targetType: 'Institution',
      targetId: institution._id,
      summary: permissionsChanged
        ? 'Updated institution profile and access permissions'
        : 'Updated institution profile & academic configuration',
      metadata: { updatedFields: Object.keys(req.body) },
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      message: 'Institution settings updated successfully.',
      data: { institution },
    });
  } catch (err) {
    return next(err);
  }
}

export async function regenerateInviteCode(req, res, next) {
  try {
    const institution = await Institution.findById(req.user.institutionId);
    if (!institution) {
      throw new AppError('Institution not found.', 404, 'INSTITUTION_NOT_FOUND');
    }

    let nextCode = generateInviteCode(institution.code.slice(0, 4));
    while (await Institution.findOne({ inviteCode: nextCode })) {
      nextCode = generateInviteCode(institution.code.slice(0, 4));
    }

    institution.inviteCode = nextCode;
    await institution.save();

    await recordAuditLog({
      institutionId: institution._id,
      actor: req.user,
      action: AUDIT_ACTIONS.INVITE_CODE_REGENERATED,
      targetType: 'Institution',
      targetId: institution._id,
      summary: 'Regenerated student invitation code',
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      message: 'Invitation code regenerated.',
      data: { inviteCode: institution.inviteCode },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listOfficers(req, res, next) {
  try {
    const officers = await User.find({
      institutionId: req.user.institutionId,
      role: ROLES.PLACEMENT_OFFICER,
    }).sort({ createdAt: -1 });

    return sendSuccess(res, {
      data: { officers: officers.map((u) => u.toSafeJSON()) },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createOfficer(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
    }

    const passwordHash = await hashPassword(password);
    const officer = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: ROLES.PLACEMENT_OFFICER,
      institutionId: req.user.institutionId,
      createdBy: req.user._id,
    });

    await recordAuditLog({
      institutionId: req.user.institutionId,
      actor: req.user,
      action: AUDIT_ACTIONS.OFFICER_CREATED,
      targetType: 'User',
      targetId: officer._id,
      summary: `Created placement officer account for ${officer.name} (${officer.email})`,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Placement officer account created.',
      data: { officer: officer.toSafeJSON() },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateOfficer(req, res, next) {
  try {
    const officer = await User.findOne({
      _id: req.params.id,
      institutionId: req.user.institutionId,
      role: ROLES.PLACEMENT_OFFICER,
    });

    if (!officer) {
      throw new AppError('Placement officer not found in your institution.', 404, 'OFFICER_NOT_FOUND');
    }

    if (req.body.name !== undefined) officer.name = req.body.name;
    if (req.body.isActive !== undefined) officer.isActive = req.body.isActive;
    await officer.save();

    await recordAuditLog({
      institutionId: req.user.institutionId,
      actor: req.user,
      action: AUDIT_ACTIONS.OFFICER_UPDATED,
      targetType: 'User',
      targetId: officer._id,
      summary: `Updated placement officer ${officer.name} (active: ${officer.isActive})`,
      metadata: req.body,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      message: 'Placement officer updated.',
      data: { officer: officer.toSafeJSON() },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getAuditLogs(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = { institutionId: req.user.institutionId };
    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('actorId', 'name email role'),
      AuditLog.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      data: { logs },
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

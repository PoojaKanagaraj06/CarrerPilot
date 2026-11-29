import Institution from '../models/Institution.js';
import StudentProfile from '../models/StudentProfile.js';
import User from '../models/User.js';
import { recordAuditLog } from '../services/auditService.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { AUDIT_ACTIONS, STUDENT_MODES } from '../utils/constants.js';

export async function getMyProfile(req, res, next) {
  try {
    let profile = await StudentProfile.findOne({ userId: req.user._id }).populate(
      'institutionId',
      'name code location website departments graduationBatches permissions'
    );

    if (!profile) {
      profile = await StudentProfile.create({
        userId: req.user._id,
        institutionId: req.user.institutionId || null,
        mode: req.user.institutionId ? STUDENT_MODES.INSTITUTION : STUDENT_MODES.INDEPENDENT,
      });
    }

    return sendSuccess(res, {
      data: {
        user: req.user.toSafeJSON(),
        profile,
        completeness: profile.computeCompleteness(),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateMyProfile(req, res, next) {
  try {
    const { name, ...profileUpdates } = req.body;

    if (name) {
      await User.findByIdAndUpdate(req.user._id, { name });
    }

    let profile = await StudentProfile.findOne({ userId: req.user._id });
    if (!profile) {
      profile = new StudentProfile({
        userId: req.user._id,
        institutionId: req.user.institutionId || null,
        mode: req.user.institutionId ? STUDENT_MODES.INSTITUTION : STUDENT_MODES.INDEPENDENT,
      });
    }

    const scalarFields = [
      'department',
      'graduationYear',
      'rollNumber',
      'cgpa',
      'activeBacklogs',
      'phone',
      'location',
      'headline',
      'bio',
      'targetRoles',
      'preferredLocations',
    ];

    for (const field of scalarFields) {
      if (profileUpdates[field] !== undefined) {
        profile[field] = profileUpdates[field];
      }
    }

    if (profileUpdates.links) {
      profile.links = { ...profile.links?.toObject?.(), ...profile.links, ...profileUpdates.links };
    }

    if (profileUpdates.resume) {
      profile.resume = {
        ...profile.resume?.toObject?.(),
        ...profile.resume,
        ...profileUpdates.resume,
        updatedAt: new Date(),
      };
    }

    if (profileUpdates.consent) {
      profile.consent = {
        ...profile.consent?.toObject?.(),
        ...profile.consent,
        ...profileUpdates.consent,
      };
    }

    if (profileUpdates.notificationPreferences) {
      profile.notificationPreferences = {
        ...profile.notificationPreferences?.toObject?.(),
        ...profile.notificationPreferences,
        ...profileUpdates.notificationPreferences,
      };
    }

    await profile.save();

    const updatedUser = await User.findById(req.user._id);
    const populatedProfile = await StudentProfile.findById(profile._id).populate(
      'institutionId',
      'name code location website departments graduationBatches permissions'
    );

    return sendSuccess(res, {
      message: 'Student profile updated successfully.',
      data: {
        user: updatedUser.toSafeJSON(),
        profile: populatedProfile,
        completeness: populatedProfile.computeCompleteness(),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function joinInstitution(req, res, next) {
  try {
    const { inviteCode, department, graduationYear, rollNumber } = req.body;
    const institution = await Institution.findOne({
      inviteCode: inviteCode.trim().toUpperCase(),
      isActive: true,
    });

    if (!institution) {
      throw new AppError('Invalid or inactive invitation code.', 400, 'INVALID_INVITE_CODE');
    }

    if (!institution.permissions?.allowStudentSelfJoin) {
      throw new AppError(
        'This institution has disabled self-service invite joining.',
        403,
        'SELF_JOIN_DISABLED'
      );
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { institutionId: institution._id },
      { new: true }
    );

    let profile = await StudentProfile.findOne({ userId: req.user._id });
    if (!profile) {
      profile = new StudentProfile({ userId: req.user._id });
    }

    profile.institutionId = institution._id;
    profile.mode = STUDENT_MODES.INSTITUTION;
    if (department) profile.department = department;
    if (graduationYear) profile.graduationYear = graduationYear;
    if (rollNumber) profile.rollNumber = rollNumber;
    await profile.save();

    await recordAuditLog({
      institutionId: institution._id,
      actor: user,
      action: AUDIT_ACTIONS.STUDENT_JOINED_INSTITUTION,
      targetType: 'StudentProfile',
      targetId: profile._id,
      summary: `Student ${user.name} linked account to ${institution.name}`,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      message: `Successfully joined ${institution.name}.`,
      data: {
        user: user.toSafeJSON(),
        institution,
        profile,
        completeness: profile.computeCompleteness(),
      },
    });
  } catch (err) {
    return next(err);
  }
}

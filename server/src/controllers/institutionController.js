import Institution from '../models/Institution.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export async function verifyInviteCode(req, res, next) {
  try {
    const code = (req.params.code || '').trim().toUpperCase();
    const institution = await Institution.findOne({ inviteCode: code, isActive: true }).select(
      'name code location departments graduationBatches permissions.allowStudentSelfJoin'
    );

    if (!institution) {
      throw new AppError('No active institution found for this invitation code.', 404, 'INVALID_INVITE_CODE');
    }

    if (!institution.permissions?.allowStudentSelfJoin) {
      throw new AppError(
        'This institution currently does not allow self-service registration via invite code.',
        403,
        'SELF_JOIN_DISABLED'
      );
    }

    return sendSuccess(res, {
      data: {
        institution: {
          id: institution._id,
          name: institution.name,
          code: institution.code,
          location: institution.location,
          departments: institution.departments,
          graduationBatches: institution.graduationBatches,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getCurrentInstitution(req, res, next) {
  try {
    const institution = await Institution.findById(req.user.institutionId);
    if (!institution) {
      throw new AppError('Institution record not found.', 404, 'INSTITUTION_NOT_FOUND');
    }

    return sendSuccess(res, { data: { institution } });
  } catch (err) {
    return next(err);
  }
}

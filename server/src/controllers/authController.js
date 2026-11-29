import env from '../config/env.js';
import Institution from '../models/Institution.js';
import StudentProfile from '../models/StudentProfile.js';
import User from '../models/User.js';
import * as authService from '../services/authService.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { ROLES } from '../utils/constants.js';

function setAuthCookie(res, token) {
  res.cookie('cp_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.cookieSecure,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export async function registerStudent(req, res, next) {
  try {
    const result = await authService.registerStudent({
      ...req.body,
      ipAddress: req.ip,
    });
    setAuthCookie(res, result.token);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Student account registered successfully.',
      data: {
        token: result.token,
        user: result.user.toSafeJSON(),
        institution: result.institution,
        profileCompleteness: result.profile.computeCompleteness(),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function registerInstitution(req, res, next) {
  try {
    const result = await authService.registerInstitution({
      ...req.body,
      ipAddress: req.ip,
    });
    setAuthCookie(res, result.token);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Institution and administrator account created successfully.',
      data: {
        token: result.token,
        user: result.user.toSafeJSON(),
        institution: result.institution,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { user, institution, token } = await authService.authenticateUser(req.body);
    setAuthCookie(res, token);

    let profileSummary = null;
    if (user.role === ROLES.STUDENT) {
      const profile = await StudentProfile.findOne({ userId: user._id });
      if (profile) {
        profileSummary = {
          mode: profile.mode,
          completeness: profile.computeCompleteness(),
        };
      }
    }

    return sendSuccess(res, {
      message: 'Logged in successfully.',
      data: {
        token,
        user: user.toSafeJSON(),
        institution,
        profileSummary,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function logout(_req, res) {
  res.clearCookie('cp_token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.cookieSecure,
  });
  return sendSuccess(res, { message: 'Logged out successfully.' });
}

export async function getMe(req, res, next) {
  try {
    const institution = req.user.institutionId
      ? await Institution.findById(req.user.institutionId)
      : null;

    let profile = null;
    let profileCompleteness = null;
    if (req.user.role === ROLES.STUDENT) {
      profile = await StudentProfile.findOne({ userId: req.user._id });
      if (profile) {
        profileCompleteness = profile.computeCompleteness();
      }
    }

    return sendSuccess(res, {
      data: {
        user: req.user.toSafeJSON(),
        institution,
        profile,
        profileCompleteness,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateAccountProfile(req, res, next) {
  try {
    const { name, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+passwordHash');

    if (!user) {
      throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
    }

    if (name) {
      user.name = name;
    }

    if (newPassword) {
      if (!currentPassword) {
        throw new AppError(
          'Current password is required to set a new password.',
          400,
          'CURRENT_PASSWORD_REQUIRED'
        );
      }
      const isValid = await user.comparePassword(currentPassword);
      if (!isValid) {
        throw new AppError('Current password is incorrect.', 400, 'INVALID_CURRENT_PASSWORD');
      }
      user.passwordHash = await authService.hashPassword(newPassword);
    }

    await user.save();

    return sendSuccess(res, {
      message: 'Account settings updated successfully.',
      data: { user: user.toSafeJSON() },
    });
  } catch (err) {
    return next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const result = await authService.createPasswordResetToken(req.body.email);
    const data = env.nodeEnv !== 'production' && result.resetToken
      ? { devResetToken: result.resetToken }
      : null;

    return sendSuccess(res, {
      message: 'If an account exists for this email, password reset instructions have been generated.',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    await authService.resetPasswordWithToken(req.body);
    return sendSuccess(res, {
      message: 'Password reset successful. You can now sign in with your new password.',
    });
  } catch (err) {
    return next(err);
  }
}

import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';
import Institution from '../models/Institution.js';
import StudentProfile from '../models/StudentProfile.js';
import { AppError } from '../utils/apiResponse.js';
import { AUDIT_ACTIONS, ROLES, STUDENT_MODES } from '../utils/constants.js';
import { generateInviteCode, recordAuditLog } from './auditService.js';

const SALT_ROUNDS = 10;

export function signToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      institutionId: user.institutionId ? String(user.institutionId) : null,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

export async function registerStudent({
  name,
  email,
  password,
  inviteCode,
  department,
  graduationYear,
  ipAddress,
}) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  let institution = null;
  if (inviteCode && inviteCode.trim()) {
    institution = await Institution.findOne({
      inviteCode: inviteCode.trim().toUpperCase(),
      isActive: true,
    });
    if (!institution) {
      throw new AppError('Invalid or inactive institution invitation code.', 400, 'INVALID_INVITE_CODE');
    }
    if (!institution.permissions?.allowStudentSelfJoin) {
      throw new AppError(
        'This institution currently restricts self-service invite code joins.',
        403,
        'SELF_JOIN_DISABLED'
      );
    }
  }

  const passwordHash = await hashPassword(password);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: ROLES.STUDENT,
    institutionId: institution ? institution._id : null,
  });

  const profile = await StudentProfile.create({
    userId: user._id,
    institutionId: institution ? institution._id : null,
    mode: institution ? STUDENT_MODES.INSTITUTION : STUDENT_MODES.INDEPENDENT,
    department: department || '',
    graduationYear: graduationYear || null,
  });

  if (institution) {
    await recordAuditLog({
      institutionId: institution._id,
      actor: user,
      action: AUDIT_ACTIONS.STUDENT_JOINED_INSTITUTION,
      targetType: 'User',
      targetId: user._id,
      summary: `Student ${user.name} registered and joined via invitation code`,
      ipAddress,
    });
  }

  const token = signToken(user);
  return { user, profile, institution, token };
}

export async function registerInstitution({
  adminName,
  adminEmail,
  password,
  institutionName,
  institutionCode,
  location,
  website,
  domain,
  ipAddress,
}) {
  const existingUser = await User.findOne({ email: adminEmail.toLowerCase() });
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const normalizedCode = institutionCode.trim().toUpperCase();
  const existingInst = await Institution.findOne({ code: normalizedCode });
  if (existingInst) {
    throw new AppError('An institution with this code already exists.', 409, 'INSTITUTION_CODE_EXISTS');
  }

  let inviteCode = generateInviteCode(normalizedCode.slice(0, 4));
  while (await Institution.findOne({ inviteCode })) {
    inviteCode = generateInviteCode(normalizedCode.slice(0, 4));
  }

  const passwordHash = await hashPassword(password);
  const adminUser = await User.create({
    name: adminName,
    email: adminEmail.toLowerCase(),
    passwordHash,
    role: ROLES.INSTITUTION_ADMIN,
  });

  const institution = await Institution.create({
    name: institutionName,
    code: normalizedCode,
    inviteCode,
    location: location || '',
    website: website || '',
    domain: domain || '',
    createdBy: adminUser._id,
  });

  adminUser.institutionId = institution._id;
  await adminUser.save();

  await recordAuditLog({
    institutionId: institution._id,
    actor: adminUser,
    action: AUDIT_ACTIONS.INSTITUTION_CREATED,
    targetType: 'Institution',
    targetId: institution._id,
    summary: `Institution ${institution.name} (${institution.code}) created`,
    ipAddress,
  });

  const token = signToken(adminUser);
  return { user: adminUser, institution, token };
}

export async function authenticateUser({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }
  if (!user.isActive) {
    throw new AppError(
      'Your account has been deactivated. Contact your institution administrator.',
      403,
      'ACCOUNT_INACTIVE'
    );
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const institution = user.institutionId
    ? await Institution.findById(user.institutionId)
    : null;

  const token = signToken(user);
  return { user, institution, token };
}

export async function createPasswordResetToken(email) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    // Return uniform response to prevent user enumeration
    return { issued: false, resetToken: null };
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.passwordResetTokenHash = tokenHash;
  user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  return { issued: true, resetToken: rawToken };
}

export async function resetPasswordWithToken({ token, newPassword }) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpiresAt');

  if (!user) {
    throw new AppError('Reset token is invalid or has expired.', 400, 'INVALID_RESET_TOKEN');
  }

  user.passwordHash = await hashPassword(newPassword);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  await user.save();

  return user;
}

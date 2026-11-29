import crypto from 'crypto';
import AuditLog from '../models/AuditLog.js';

export function generateInviteCode(prefix = 'CP') {
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${random}`;
}

export async function recordAuditLog({
  institutionId,
  actor,
  action,
  targetType = '',
  targetId = '',
  summary,
  metadata = {},
  ipAddress = '',
}) {
  if (!institutionId || !actor) return null;

  return AuditLog.create({
    institutionId,
    actorId: actor._id,
    actorRole: actor.role,
    action,
    targetType,
    targetId: targetId ? String(targetId) : '',
    summary,
    metadata,
    ipAddress,
  });
}

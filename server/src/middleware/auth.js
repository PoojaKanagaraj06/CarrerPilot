import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';
import { AppError } from '../utils/apiResponse.js';

/**
 * Extracts JWT from Authorization Bearer header or auth cookie and attaches req.user.
 */
export async function protect(req, _res, next) {
  try {
    let token = null;
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.cookies?.cp_token) {
      token = req.cookies.cp_token;
    }

    if (!token) {
      throw new AppError('Authentication required. Please log in.', 401, 'UNAUTHORIZED');
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.sub);

    if (!user || !user.isActive) {
      throw new AppError('Account is inactive or no longer exists.', 401, 'ACCOUNT_INACTIVE');
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Enforces that req.user.role is among allowedRoles.
 */
export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN')
      );
    }
    return next();
  };
}

/**
 * Enforces that the authenticated user is associated with an active institution tenant.
 * Prevents cross-tenant queries when institutionId is absent.
 */
export function requireInstitutionScope(req, _res, next) {
  if (!req.user?.institutionId) {
    return next(
      new AppError(
        'This action requires an active institution association.',
        403,
        'INSTITUTION_REQUIRED'
      )
    );
  }
  return next();
}

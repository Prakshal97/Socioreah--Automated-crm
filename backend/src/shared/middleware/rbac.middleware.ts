/**
 * RBAC (Role-Based Access Control) Middleware
 * Restricts route access based on user roles
 */

import { Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { sendForbidden } from '../../shared/utils/response';
import { AuthenticatedRequest } from '../../shared/types';

/**
 * Middleware factory to require specific roles.
 * Usage: requireRole('ADMIN', 'MANAGER')
 */
export function requireRole(...roles: Role[]) {
  return (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.user) {
      sendForbidden(res, 'Authentication required');
      return;
    }

    if (!roles.includes(req.user.role)) {
      sendForbidden(
        res,
        `Access restricted to: ${roles.join(', ')}. Your role: ${req.user.role}`
      );
      return;
    }

    next();
  };
}

/**
 * Convenience middlewares for common role patterns
 */
export const adminOnly = requireRole(Role.ADMIN);
export const adminOrManager = requireRole(Role.ADMIN, Role.MANAGER);
export const anyRole = requireRole(
  Role.ADMIN,
  Role.MANAGER,
  Role.SALES_EXECUTIVE
);

export default { requireRole, adminOnly, adminOrManager, anyRole };

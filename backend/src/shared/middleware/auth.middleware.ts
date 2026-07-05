/**
 * Authentication Middleware
 * Verifies JWT tokens and attaches user payload to request
 */

import { Response, NextFunction } from 'express';
import { extractTokenFromHeader, verifyToken } from '../utils/jwt';
import { sendUnauthorized } from '../../shared/utils/response';
import { AuthenticatedRequest } from '../../shared/types';

export function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const token = extractTokenFromHeader(req.headers.authorization);

  if (!token) {
    sendUnauthorized(res, 'No authentication token provided');
    return;
  }

  try {
    const payload = verifyToken(token);
    req.user = payload;
    next();
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Authentication failed';
    sendUnauthorized(res, message);
  }
}

export default { authenticate };

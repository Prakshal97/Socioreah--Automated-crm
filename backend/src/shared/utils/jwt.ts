/**
 * JWT Utility
 * Sign and verify JSON Web Tokens for authentication
 */

import jwt from 'jsonwebtoken';
import { JwtPayload } from '../../shared/types';

const JWT_SECRET = process.env.JWT_SECRET || 'socioreact-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Sign a JWT token with the user payload.
 */
export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
    issuer: 'socioreact',
    audience: 'socioreact-users',
  } as jwt.SignOptions);
}

/**
 * Verify and decode a JWT token.
 */
export function verifyToken(token: string): JwtPayload {
  try {
    const decoded = jwt.verify(token, JWT_SECRET, {
      issuer: 'socioreact',
      audience: 'socioreact-users',
    }) as JwtPayload;
    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Token has expired. Please log in again.');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Invalid token. Please log in again.');
    }
    throw error;
  }
}

/**
 * Extract the token from the Authorization header.
 */
export function extractTokenFromHeader(
  authHeader: string | undefined
): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7);
}

export default { signToken, verifyToken, extractTokenFromHeader };

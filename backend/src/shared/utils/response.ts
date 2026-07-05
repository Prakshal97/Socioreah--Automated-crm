/**
 * API Response Utility
 * Standardized response format for all API endpoints
 */

import { Response } from 'express';
import { ApiResponse, PaginationMeta } from '../../shared/types';

export function sendSuccess<T>(
  res: Response,
  data?: T,
  message?: string,
  statusCode = 200,
  meta?: PaginationMeta
): Response {
  const response: ApiResponse<T> = {
    success: true,
    message,
    data,
    meta,
  };
  return res.status(statusCode).json(response);
}

export function sendError(
  res: Response,
  message: string,
  statusCode = 400,
  error?: string
): Response {
  const response: ApiResponse = {
    success: false,
    message,
    error,
  };
  return res.status(statusCode).json(response);
}

export function sendCreated<T>(
  res: Response,
  data?: T,
  message = 'Resource created successfully'
): Response {
  return sendSuccess(res, data, message, 201);
}

export function sendNotFound(
  res: Response,
  message = 'Resource not found'
): Response {
  return sendError(res, message, 404);
}

export function sendUnauthorized(
  res: Response,
  message = 'Unauthorized access'
): Response {
  return sendError(res, message, 401);
}

export function sendForbidden(
  res: Response,
  message = 'Access forbidden'
): Response {
  return sendError(res, message, 403);
}

export function buildPaginationMeta(
  total: number,
  page: number,
  limit: number
): PaginationMeta {
  const totalPages = Math.ceil(total / limit);
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

export default {
  sendSuccess,
  sendError,
  sendCreated,
  sendNotFound,
  sendUnauthorized,
  sendForbidden,
  buildPaginationMeta,
};

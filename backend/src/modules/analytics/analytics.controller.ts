/**
 * Analytics Controller
 */

import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../shared/types';
import * as analyticsService from './analytics.service';
import { sendSuccess } from '../../shared/utils/response';

export async function getDashboardOverview(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await analyticsService.getDashboardOverview();
    sendSuccess(res, data);
  } catch (error) { next(error); }
}

export async function getLeadsPerMonth(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await analyticsService.getLeadsPerMonth();
    sendSuccess(res, data);
  } catch (error) { next(error); }
}

export async function getEmailsPerWeek(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await analyticsService.getEmailsPerWeek();
    sendSuccess(res, data);
  } catch (error) { next(error); }
}

export async function getPipelineDistribution(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await analyticsService.getPipelineDistribution();
    sendSuccess(res, data);
  } catch (error) { next(error); }
}

export async function getCampaignPerformance(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await analyticsService.getCampaignPerformance();
    sendSuccess(res, data);
  } catch (error) { next(error); }
}

export async function getRecentActivity(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { limit } = req.query as { limit?: string };
    const data = await analyticsService.getRecentActivity(limit ? parseInt(limit) : 20);
    sendSuccess(res, data);
  } catch (error) { next(error); }
}

export async function getUpcomingFollowUps(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { limit } = req.query as { limit?: string };
    const data = await analyticsService.getUpcomingFollowUps(limit ? parseInt(limit) : 10);
    sendSuccess(res, data);
  } catch (error) { next(error); }
}

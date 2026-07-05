/**
 * Campaigns Controller
 */

import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../shared/types';
import * as campaignService from './campaign.service';
import { sendSuccess, sendCreated, sendError } from '../../shared/utils/response';
import prisma from '../../shared/config/database';

export async function getCampaigns(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await campaignService.getCampaigns(req.query as Record<string, string>);
    sendSuccess(res, result.campaigns, undefined, 200, {
      total: result.total, page: 1, limit: 20, totalPages: Math.ceil(result.total / 20),
      hasNextPage: false, hasPrevPage: false,
    });
  } catch (error) { next(error); }
}

export async function getCampaignById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaign = await campaignService.getCampaignById(req.params.id);
    sendSuccess(res, campaign);
  } catch (error) { next(error); }
}

export async function createCampaign(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaign = await campaignService.createCampaign(req.body, req.user?.userId);
    sendCreated(res, campaign, 'Campaign created successfully');
  } catch (error) { next(error); }
}

export async function updateCampaign(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaign = await prisma.campaign.update({ where: { id: req.params.id }, data: req.body });
    sendSuccess(res, campaign, 'Campaign updated');
  } catch (error) { next(error); }
}

export async function deleteCampaign(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await prisma.campaign.delete({ where: { id: req.params.id } });
    sendSuccess(res, null, 'Campaign deleted');
  } catch (error) { next(error); }
}

export async function sendCampaign(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { smtpConfigId } = req.body;
    // Run in background
    campaignService.sendCampaign(req.params.id, smtpConfigId).catch(console.error);
    sendSuccess(res, null, 'Campaign sending started');
  } catch (error) { next(error); }
}

export async function pauseCampaign(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaign = await prisma.campaign.update({
      where: { id: req.params.id },
      data: { status: 'PAUSED' },
    });
    sendSuccess(res, campaign, 'Campaign paused');
  } catch (error) { next(error); }
}

export async function addLeadsToCampaign(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { leadIds } = req.body;
    if (!leadIds || !Array.isArray(leadIds)) { sendError(res, 'leadIds array required'); return; }
    await prisma.campaignLead.createMany({
      data: leadIds.map((leadId: string) => ({ campaignId: req.params.id, leadId })),
      skipDuplicates: true,
    });
    sendSuccess(res, null, `${leadIds.length} leads added to campaign`);
  } catch (error) { next(error); }
}

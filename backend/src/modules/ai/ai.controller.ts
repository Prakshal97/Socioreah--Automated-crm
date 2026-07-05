/**
 * AI Controller
 */

import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../shared/types';
import * as aiService from './ai.service';
import { sendSuccess, sendError } from '../../shared/utils/response';
import prisma from '../../shared/config/database';

export async function generateEmail(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await aiService.generateEmail(req.body);
    sendSuccess(res, result, 'Email generated successfully');
  } catch (error) { next(error); }
}

export async function testConnection(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await aiService.testOpenAIConnection();
    if (result.success) {
      sendSuccess(res, result, 'OpenAI connection successful');
    } else {
      sendError(res, result.error || 'Connection failed', 400);
    }
  } catch (error) { next(error); }
}

export async function scoreLeadOpportunities(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const scores = await aiService.scoreLeadOpportunities(req.body);

    // Save scores to lead if leadId provided
    if (req.body.leadId) {
      await prisma.lead.update({
        where: { id: req.body.leadId },
        data: {
          websiteScore: scores.websiteScore,
          seoScore: scores.seoScore,
          socialScore: scores.socialScore,
          leadScore: scores.leadScore,
        },
      });
    }

    sendSuccess(res, scores);
  } catch (error) { next(error); }
}

export async function getOpenAIConfig(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const config = await prisma.openAIConfig.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    // Don't expose the raw API key
    if (config) {
      const safeConfig = {
        ...config,
        apiKey: config.apiKey ? '***' + config.apiKey.slice(-4) : null,
      };
      sendSuccess(res, safeConfig);
    } else {
      sendSuccess(res, null);
    }
  } catch (error) { next(error); }
}

export async function saveOpenAIConfig(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { apiKey, model, temperature, maxTokens, systemPrompt } = req.body;

    // Deactivate existing configs
    await prisma.openAIConfig.updateMany({ data: { isActive: false } });

    const existingConfig = await prisma.openAIConfig.findFirst();
    const apiKeyToSave = apiKey?.startsWith('***')
      ? existingConfig?.apiKey || ''
      : (apiKey || existingConfig?.apiKey || '');

    const config = await prisma.openAIConfig.create({
      data: { apiKey: apiKeyToSave, model, temperature, maxTokens, systemPrompt, isActive: true },
    });

    sendSuccess(res, { ...config, apiKey: '***' + config.apiKey.slice(-4) }, 'OpenAI settings saved');
  } catch (error) { next(error); }
}

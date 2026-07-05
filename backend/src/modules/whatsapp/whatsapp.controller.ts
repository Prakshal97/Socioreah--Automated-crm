/**
 * WhatsApp Controller
 */

import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../shared/types';
import * as whatsappService from './whatsapp.service';
import { sendSuccess, sendError } from '../../shared/utils/response';

export async function generate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { leadId, tone, customInstructions, enableEmoji } = req.body;
    if (!leadId) { sendError(res, 'leadId is required', 400); return; }

    const result = await whatsappService.generateWhatsAppMessage(
      { leadId, tone, customInstructions, enableEmoji },
      req.user?.userId
    );
    sendSuccess(res, result, 'WhatsApp message generated');
  } catch (error) { next(error); }
}

export async function bulkGenerate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { leadIds, tone, customInstructions, enableEmoji } = req.body;
    if (!leadIds || !Array.isArray(leadIds) || leadIds.length === 0) {
      sendError(res, 'leadIds array is required', 400); return;
    }

    const results = await whatsappService.bulkGenerateWhatsApp(
      { leadIds, tone, customInstructions, enableEmoji },
      req.user?.userId
    );
    sendSuccess(res, results, `Generated ${results.length} messages`);
  } catch (error) { next(error); }
}

export async function markOpened(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const waUrl = await whatsappService.markOpened(req.params.id);
    sendSuccess(res, { waUrl }, 'Marked as opened');
  } catch (error) { next(error); }
}

export async function markCopied(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await whatsappService.markCopied(req.params.id);
    sendSuccess(res, null, 'Copy event logged');
  } catch (error) { next(error); }
}

export async function confirmSent(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await whatsappService.markSentConfirmed(req.params.id);
    sendSuccess(res, null, 'Confirmed as sent');
  } catch (error) { next(error); }
}

export async function setReplyStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { replyStatus } = req.body;
    if (!replyStatus) { sendError(res, 'replyStatus is required', 400); return; }

    await whatsappService.updateReplyStatus(req.params.id, replyStatus, req.user?.userId);
    sendSuccess(res, null, 'Reply status updated');
  } catch (error) { next(error); }
}

export async function getByLead(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const messages = await whatsappService.getMessagesByLead(req.params.leadId);
    sendSuccess(res, messages);
  } catch (error) { next(error); }
}

export async function getAnalytics(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const analytics = await whatsappService.getWhatsAppAnalytics();
    sendSuccess(res, analytics);
  } catch (error) { next(error); }
}

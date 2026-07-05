/**
 * Leads Controller
 */

import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../shared/types';
import * as leadService from './lead.service';
import * as importService from './import.service';
import { sendSuccess, sendCreated, sendError } from '../../shared/utils/response';

export async function getLeads(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { page, limit, search, sortBy, sortOrder, ...filters } = req.query as Record<string, string>;
    const result = await leadService.getLeads({
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 25,
      search,
      sortBy,
      sortOrder: sortOrder as 'asc' | 'desc',
      ...filters,
    });
    sendSuccess(res, result.leads, undefined, 200, result.meta);
  } catch (error) { next(error); }
}

export async function getLeadById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const lead = await leadService.getLeadById(req.params.id);
    sendSuccess(res, lead);
  } catch (error) { next(error); }
}

export async function createLead(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const lead = await leadService.createLead(req.body, req.user?.userId);
    sendCreated(res, lead, 'Lead created successfully');
  } catch (error) { next(error); }
}

export async function updateLead(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const lead = await leadService.updateLead(req.params.id, req.body, req.user?.userId);
    sendSuccess(res, lead, 'Lead updated successfully');
  } catch (error) { next(error); }
}

export async function deleteLead(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await leadService.deleteLead(req.params.id);
    sendSuccess(res, null, 'Lead deleted successfully');
  } catch (error) { next(error); }
}

export async function bulkDeleteLeads(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) { sendError(res, 'ids array is required'); return; }
    const count = await leadService.bulkDeleteLeads(ids);
    sendSuccess(res, { deleted: count }, `${count} leads deleted`);
  } catch (error) { next(error); }
}

export async function bulkAssignLeads(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { ids, assignedToId } = req.body;
    if (!ids || !assignedToId) { sendError(res, 'ids and assignedToId are required'); return; }
    const count = await leadService.bulkAssignLeads(ids, assignedToId);
    sendSuccess(res, { assigned: count }, `${count} leads assigned`);
  } catch (error) { next(error); }
}

export async function updatePipelineStage(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { stage } = req.body;
    const lead = await leadService.updatePipelineStage(req.params.id, stage, req.user?.userId);
    sendSuccess(res, lead, 'Pipeline stage updated');
  } catch (error) { next(error); }
}

export async function getLeadsByPipelineStage(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { assignedToId, search } = req.query as Record<string, string>;
    const grouped = await leadService.getLeadsByPipelineStage({ assignedToId, search });
    sendSuccess(res, grouped);
  } catch (error) { next(error); }
}

export async function addNote(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { note } = req.body;
    const activity = await leadService.addNote(req.params.id, note, req.user?.userId);
    sendSuccess(res, activity, 'Note added');
  } catch (error) { next(error); }
}

export async function importLeads(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.file) { sendError(res, 'No file uploaded'); return; }
    const result = await importService.importLeads(req.file.path, req.user?.userId);
    sendSuccess(res, result, `Import completed: ${result.imported} leads imported`);
  } catch (error) { next(error); }
}

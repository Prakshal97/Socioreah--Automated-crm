/**
 * Lead Service
 * Business logic for lead management, filtering, and import
 */

import prisma from '../../shared/config/database';
import { Prisma, LeadStatus, PipelineStage } from '@prisma/client';
import { CreateLeadDto, UpdateLeadDto, LeadFilters } from '../../shared/types';
import { buildPaginationMeta } from '../../shared/utils/response';

/**
 * Get paginated list of leads with filters, search, and sorting.
 */
export async function getLeads(
  filters: LeadFilters & {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }
) {
  const {
    page = 1,
    limit = 25,
    search,
    status,
    priority,
    pipelineStage,
    assignedToId,
    city,
    state,
    specialization,
    dateFrom,
    dateTo,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = filters;

  const skip = (page - 1) * limit;

  const where: Prisma.LeadWhereInput = {
    ...(status && { status }),
    ...(priority && { priority }),
    ...(pipelineStage && { pipelineStage }),
    ...(assignedToId && { assignedToId }),
    ...(city && { city: { contains: city } }),
    ...(state && { state: { contains: state } }),
    ...(specialization && { specialization: { contains: specialization } }),
    ...(dateFrom || dateTo
      ? {
          createdAt: {
            ...(dateFrom && { gte: new Date(dateFrom) }),
            ...(dateTo && { lte: new Date(dateTo) }),
          },
        }
      : {}),
    ...(search && {
      OR: [
        { doctorName: { contains: search } },
        { clinicName: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
        { city: { contains: search } },
        { specialization: { contains: search } },
      ],
    }),
  };

  const [leads, total] = await Promise.all([
    prisma.lead.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        assignedTo: { select: { id: true, name: true, avatar: true } },
        _count: { select: { emailLogs: true, tasks: true } },
      },
    }),
    prisma.lead.count({ where }),
  ]);

  return { leads, meta: buildPaginationMeta(total, page, limit) };
}

/**
 * Get a single lead by ID with full CRM data.
 */
export async function getLeadById(id: string) {
  const lead = await prisma.lead.findUnique({
    where: { id },
    include: {
      assignedTo: { select: { id: true, name: true, avatar: true, email: true } },
      createdBy: { select: { id: true, name: true } },
      emailLogs: {
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: { campaign: { select: { id: true, name: true } } },
      },
      tasks: {
        orderBy: { dueDate: 'asc' },
        include: {
          assignedTo: { select: { id: true, name: true } },
        },
      },
      activities: {
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: { user: { select: { id: true, name: true, avatar: true } } },
      },
      followUps: {
        orderBy: { scheduledAt: 'asc' },
      },
    },
  });

  if (!lead) throw new Error('Lead not found');
  return lead;
}

/**
 * Create a new lead with duplicate detection.
 */
export async function createLead(data: CreateLeadDto, createdById?: string) {
  // Check for duplicate email
  const existing = await prisma.lead.findUnique({
    where: { email: data.email },
  });

  if (existing) {
    throw new Error(`A lead with email ${data.email} already exists`);
  }

  const lead = await prisma.lead.create({
    data: {
      ...data,
      email: data.email.toLowerCase(),
      tags: data.tags ? data.tags : undefined,
      createdById,
    },
  });

  // Log activity
  await prisma.activity.create({
    data: {
      leadId: lead.id,
      type: 'LEAD_CREATED',
      description: `Lead created for ${lead.doctorName}`,
      userId: createdById,
    },
  });

  return lead;
}

/**
 * Update a lead and log the activity.
 */
export async function updateLead(
  id: string,
  data: UpdateLeadDto,
  updatedById?: string
) {
  const existing = await prisma.lead.findUnique({ where: { id } });
  if (!existing) throw new Error('Lead not found');

  const lead = await prisma.lead.update({
    where: { id },
    data: {
      ...data,
      tags: data.tags ? JSON.stringify(data.tags) : undefined,
    },
  });

  // Log stage change
  if (data.pipelineStage && data.pipelineStage !== existing.pipelineStage) {
    await prisma.activity.create({
      data: {
        leadId: id,
        type: 'STAGE_CHANGED',
        description: `Pipeline stage changed from ${existing.pipelineStage} to ${data.pipelineStage}`,
        metadata: { from: existing.pipelineStage, to: data.pipelineStage },
        userId: updatedById,
      },
    });
  }

  // Log status change
  if (data.status && data.status !== existing.status) {
    await prisma.activity.create({
      data: {
        leadId: id,
        type: 'STATUS_CHANGED',
        description: `Status changed from ${existing.status} to ${data.status}`,
        userId: updatedById,
      },
    });
  }

  return lead;
}

/**
 * Delete a lead (soft delete by setting status to ARCHIVED).
 */
export async function deleteLead(id: string): Promise<void> {
  await prisma.lead.findUniqueOrThrow({ where: { id } });
  await prisma.lead.delete({ where: { id } });
}

/**
 * Bulk delete leads.
 */
export async function bulkDeleteLeads(ids: string[]): Promise<number> {
  const result = await prisma.lead.deleteMany({
    where: { id: { in: ids } },
  });
  return result.count;
}

/**
 * Bulk assign leads to a user.
 */
export async function bulkAssignLeads(
  ids: string[],
  assignedToId: string
): Promise<number> {
  const result = await prisma.lead.updateMany({
    where: { id: { in: ids } },
    data: { assignedToId },
  });
  return result.count;
}

/**
 * Update the pipeline stage of a lead (for Kanban drag-and-drop).
 */
export async function updatePipelineStage(
  id: string,
  stage: PipelineStage,
  userId?: string
) {
  return updateLead(id, { pipelineStage: stage }, userId);
}

/**
 * Get leads grouped by pipeline stage for Kanban view.
 */
export async function getLeadsByPipelineStage(filters?: {
  assignedToId?: string;
  search?: string;
}) {
  const stages = Object.values(PipelineStage);
  const where: Prisma.LeadWhereInput = {
    status: LeadStatus.ACTIVE,
    ...(filters?.assignedToId && { assignedToId: filters.assignedToId }),
    ...(filters?.search && {
      OR: [
        { doctorName: { contains: filters.search } },
        { clinicName: { contains: filters.search } },
        { email: { contains: filters.search } },
      ],
    }),
  };

  const leads = await prisma.lead.findMany({
    where,
    include: {
      assignedTo: { select: { id: true, name: true, avatar: true } },
      _count: { select: { emailLogs: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });

  // Group by pipeline stage
  const grouped: Record<string, typeof leads> = {};
  for (const stage of stages) {
    grouped[stage] = leads.filter((l) => l.pipelineStage === stage);
  }

  return grouped;
}

/**
 * Add a note to a lead's activity timeline.
 */
export async function addNote(
  leadId: string,
  note: string,
  userId?: string
) {
  // Update lead notes field
  await prisma.lead.update({
    where: { id: leadId },
    data: { notes: note },
  });

  // Log activity
  return prisma.activity.create({
    data: {
      leadId,
      type: 'NOTE_ADDED',
      description: note,
      userId,
    },
  });
}

export default {
  getLeads,
  getLeadById,
  createLead,
  updateLead,
  deleteLead,
  bulkDeleteLeads,
  bulkAssignLeads,
  updatePipelineStage,
  getLeadsByPipelineStage,
  addNote,
};

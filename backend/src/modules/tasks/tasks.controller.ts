/**
 * Tasks Controller
 */

import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../shared/types';
import { sendSuccess, sendCreated } from '../../shared/utils/response';
import prisma from '../../shared/config/database';

export async function getTasks(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { leadId, assignedToId, completed, priority, page = '1', limit = '25' } = req.query as Record<string, string>;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {
      ...(leadId && { leadId }),
      ...(assignedToId && { assignedToId }),
      ...(completed !== undefined && { completed: completed === 'true' }),
      ...(priority && { priority: priority as never }),
    };

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where, skip, take: parseInt(limit),
        orderBy: [{ completed: 'asc' }, { dueDate: 'asc' }],
        include: {
          lead: { select: { id: true, doctorName: true, clinicName: true } },
          assignedTo: { select: { id: true, name: true, avatar: true } },
        },
      }),
      prisma.task.count({ where }),
    ]);

    sendSuccess(res, tasks, undefined, 200, {
      total, page: parseInt(page), limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit)),
      hasNextPage: parseInt(page) < Math.ceil(total / parseInt(limit)),
      hasPrevPage: parseInt(page) > 1,
    });
  } catch (error) { next(error); }
}

export async function createTask(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const task = await prisma.task.create({
      data: { ...req.body, createdById: req.user?.userId },
      include: {
        lead: { select: { id: true, doctorName: true } },
        assignedTo: { select: { id: true, name: true } },
      },
    });

    if (task.leadId) {
      await prisma.activity.create({
        data: { leadId: task.leadId, type: 'TASK_CREATED', description: `Task created: "${task.title}"`, userId: req.user?.userId },
      });
    }

    sendCreated(res, task, 'Task created');
  } catch (error) { next(error); }
}

export async function updateTask(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { completed } = req.body;
    const data = {
      ...req.body,
      ...(completed === true && { completedAt: new Date() }),
      ...(completed === false && { completedAt: null }),
    };

    const task = await prisma.task.update({
      where: { id: req.params.id },
      data,
      include: { lead: { select: { id: true, doctorName: true } } },
    });

    if (completed === true && task.leadId) {
      await prisma.activity.create({
        data: { leadId: task.leadId, type: 'TASK_COMPLETED', description: `Task completed: "${task.title}"`, userId: req.user?.userId },
      });
    }

    sendSuccess(res, task, 'Task updated');
  } catch (error) { next(error); }
}

export async function deleteTask(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await prisma.task.delete({ where: { id: req.params.id } });
    sendSuccess(res, null, 'Task deleted');
  } catch (error) { next(error); }
}

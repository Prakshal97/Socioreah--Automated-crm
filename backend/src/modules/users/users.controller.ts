/**
 * Users Controller
 */

import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../shared/types';
import { sendSuccess, sendError } from '../../shared/utils/response';
import { hashPassword } from '../../shared/utils/bcrypt';
import prisma from '../../shared/config/database';

export async function getUsers(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, name: true, email: true, role: true, avatar: true,
        phone: true, isActive: true, lastLoginAt: true, createdAt: true,
        _count: { select: { assignedLeads: true, tasks: true } },
      },
    });
    sendSuccess(res, users);
  } catch (error) { next(error); }
}

export async function getUserById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: req.params.id },
      select: {
        id: true, name: true, email: true, role: true, avatar: true,
        phone: true, isActive: true, lastLoginAt: true, createdAt: true,
      },
    });
    sendSuccess(res, user);
  } catch (error) { next(error); }
}

export async function updateUser(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { password, ...data } = req.body;
    const updateData: Record<string, unknown> = { ...data };

    if (password) {
      updateData.password = await hashPassword(password);
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: updateData,
      select: { id: true, name: true, email: true, role: true, avatar: true, phone: true, isActive: true },
    });
    sendSuccess(res, user, 'User updated');
  } catch (error) { next(error); }
}

export async function toggleUserStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.params.id } });

    if (req.user?.userId === req.params.id) {
      sendError(res, 'Cannot deactivate your own account', 400);
      return;
    }

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: !user.isActive },
      select: { id: true, name: true, isActive: true },
    });
    sendSuccess(res, updated, `User ${updated.isActive ? 'activated' : 'deactivated'}`);
  } catch (error) { next(error); }
}

export async function deleteUser(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (req.user?.userId === req.params.id) {
      sendError(res, 'Cannot delete your own account', 400);
      return;
    }
    await prisma.user.delete({ where: { id: req.params.id } });
    sendSuccess(res, null, 'User deleted');
  } catch (error) { next(error); }
}

export async function updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, phone, avatar } = req.body;
    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: { name, phone, avatar },
      select: { id: true, name: true, email: true, role: true, avatar: true, phone: true },
    });
    sendSuccess(res, user, 'Profile updated');
  } catch (error) { next(error); }
}

export async function getNotifications(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    sendSuccess(res, notifications);
  } catch (error) { next(error); }
}

export async function markNotificationRead(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { all } = req.body;
    if (all) {
      await prisma.notification.updateMany({
        where: { userId: req.user!.userId },
        data: { isRead: true },
      });
    } else {
      await prisma.notification.update({
        where: { id: req.params.id },
        data: { isRead: true },
      });
    }
    sendSuccess(res, null, 'Notifications marked as read');
  } catch (error) { next(error); }
}

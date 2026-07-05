/**
 * Templates Controller
 */

import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../shared/types';
import { sendSuccess, sendCreated } from '../../shared/utils/response';
import prisma from '../../shared/config/database';
import { TEMPLATE_VARIABLES } from '../../shared/utils/templateEngine';

export async function getTemplates(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { search } = req.query as { search?: string };
    const templates = await prisma.emailTemplate.findMany({
      where: {
        isActive: true,
        ...(search && {
          OR: [
            { name: { contains: search } },
            { subject: { contains: search } },
          ],
        }),
      },
      orderBy: { createdAt: 'desc' },
    });
    sendSuccess(res, templates);
  } catch (error) { next(error); }
}

export async function getTemplateById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const template = await prisma.emailTemplate.findUniqueOrThrow({ where: { id: req.params.id } });
    sendSuccess(res, template);
  } catch (error) { next(error); }
}

export async function createTemplate(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const template = await prisma.emailTemplate.create({ data: req.body });
    sendCreated(res, template, 'Template created');
  } catch (error) { next(error); }
}

export async function updateTemplate(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const template = await prisma.emailTemplate.update({ where: { id: req.params.id }, data: req.body });
    sendSuccess(res, template, 'Template updated');
  } catch (error) { next(error); }
}

export async function deleteTemplate(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await prisma.emailTemplate.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });
    sendSuccess(res, null, 'Template deleted');
  } catch (error) { next(error); }
}

export async function duplicateTemplate(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const original = await prisma.emailTemplate.findUniqueOrThrow({ where: { id: req.params.id } });
    const copy = await prisma.emailTemplate.create({
      data: {
        name: `${original.name} (Copy)`,
        subject: original.subject,
        body: original.body,
        preview: original.preview,
        variables: original.variables as any,
      },
    });
    sendCreated(res, copy, 'Template duplicated');
  } catch (error) { next(error); }
}

export async function getTemplateVariables(_req: AuthenticatedRequest, res: Response): Promise<void> {
  sendSuccess(res, TEMPLATE_VARIABLES);
}

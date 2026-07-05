/**
 * Settings Controller
 * SMTP and general configuration management
 */

import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../shared/types';
import { sendSuccess, sendCreated, sendError } from '../../shared/utils/response';
import { testSMTPConnection } from '../../shared/config/nodemailer';
import { sendTestEmail } from '../../infrastructure/smtp/email.service';
import prisma from '../../shared/config/database';
import { SMTPEncryption } from '@prisma/client';

export async function getSMTPConfigs(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const configs = await prisma.sMTPConfig.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, name: true, provider: true, host: true, port: true,
        username: true, encryption: true, fromName: true, fromEmail: true,
        isDefault: true, isActive: true, createdAt: true,
      },
    });
    sendSuccess(res, configs);
  } catch (error) { next(error); }
}

export async function createSMTPConfig(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, provider, host, port, username, password, encryption, fromName, fromEmail, isDefault } = req.body;

    if (isDefault) {
      await prisma.sMTPConfig.updateMany({ data: { isDefault: false } });
    }

    const config = await prisma.sMTPConfig.create({
      data: { name, provider, host, port, username, password, encryption, fromName, fromEmail, isDefault: isDefault || false },
      select: {
        id: true, name: true, provider: true, host: true, port: true,
        username: true, encryption: true, fromName: true, fromEmail: true,
        isDefault: true, isActive: true, createdAt: true,
      },
    });
    sendCreated(res, config, 'SMTP configuration saved');
  } catch (error) { next(error); }
}

export async function updateSMTPConfig(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { isDefault, ...data } = req.body;

    if (isDefault) {
      await prisma.sMTPConfig.updateMany({ data: { isDefault: false } });
    }

    const config = await prisma.sMTPConfig.update({
      where: { id: req.params.id },
      data: { ...data, isDefault },
    });
    sendSuccess(res, config, 'SMTP configuration updated');
  } catch (error) { next(error); }
}

export async function deleteSMTPConfig(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await prisma.sMTPConfig.delete({ where: { id: req.params.id } });
    sendSuccess(res, null, 'SMTP configuration deleted');
  } catch (error) { next(error); }
}

export async function testSMTP(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { host, port, username, password, encryption } = req.body;
    const secure = encryption === SMTPEncryption.SSL || port === 465;

    const success = await testSMTPConnection({
      host, port, secure,
      auth: { user: username, pass: password },
      tls: { rejectUnauthorized: false },
    });

    if (success) {
      sendSuccess(res, null, 'SMTP connection successful!');
    } else {
      sendError(res, 'SMTP connection failed. Please check your settings.', 400);
    }
  } catch (error) { next(error); }
}

export async function sendSMTPTestEmail(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { to, smtpConfigId } = req.body;
    if (!to) { sendError(res, 'Recipient email is required'); return; }
    await sendTestEmail(to, smtpConfigId);
    sendSuccess(res, null, `Test email sent to ${to}`);
  } catch (error) { next(error); }
}

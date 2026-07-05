/**
 * Email Service
 * Handles email sending via Nodemailer with queue, tracking, and retry logic
 */

import { v4 as uuidv4 } from 'uuid';
import prisma from '../../shared/config/database';
import { getTransporter } from '../../shared/config/nodemailer';
import { SendEmailDto } from '../../shared/types';
import { EmailStatus } from '@prisma/client';

// In-memory email queue (can be replaced with Redis/Bull for production scale)
const emailQueue: Array<{
  id: string;
  data: SendEmailDto;
  attempts: number;
  maxAttempts: number;
}> = [];

let isProcessingQueue = false;

/**
 * Add an email to the sending queue.
 */
export function queueEmail(data: SendEmailDto, maxAttempts = 3): string {
  const id = uuidv4();
  emailQueue.push({ id, data, attempts: 0, maxAttempts });
  return id;
}

/**
 * Process the email queue - sends emails with rate limiting.
 */
export async function processEmailQueue(): Promise<void> {
  if (isProcessingQueue || emailQueue.length === 0) return;

  isProcessingQueue = true;
  const delay = parseInt(process.env.EMAIL_QUEUE_DELAY || '2000');

  while (emailQueue.length > 0) {
    const item = emailQueue.shift();
    if (!item) break;

    try {
      await sendEmailDirect(item.data);
    } catch (error) {
      console.error(`Failed to send email (attempt ${item.attempts + 1}):`, error);

      if (item.attempts < item.maxAttempts - 1) {
        item.attempts++;
        emailQueue.push(item); // Re-queue
      } else {
        // Mark as failed in database if it has a leadId
        if (item.data.leadId) {
          await prisma.emailLog.updateMany({
            where: { leadId: item.data.leadId, status: EmailStatus.QUEUED },
            data: {
              status: EmailStatus.FAILED,
              errorMsg: error instanceof Error ? error.message : 'Unknown error',
            },
          });
        }
      }
    }

    // Rate limiting delay between emails
    if (emailQueue.length > 0) {
      await sleep(delay);
    }
  }

  isProcessingQueue = false;
}

/**
 * Send an email directly (bypassing queue).
 */
export async function sendEmailDirect(data: SendEmailDto): Promise<void> {
  const transporter = await getTransporter(data.smtpConfigId);
  const trackingId = uuidv4();

  // Build tracking pixel HTML
  const trackingPixel = data.leadId
    ? `<img src="${process.env.API_URL}/api/emails/track/open/${trackingId}" width="1" height="1" style="display:none;" />`
    : '';

  // Add tracking pixel to email body
  const htmlWithTracking = data.html + trackingPixel;

  // Get SMTP config for from details
  const smtpConfig = data.smtpConfigId
    ? await prisma.sMTPConfig.findUnique({ where: { id: data.smtpConfigId } })
    : await prisma.sMTPConfig.findFirst({ where: { isDefault: true } });

  const fromName =
    smtpConfig?.fromName || process.env.SMTP_FROM_NAME || 'Sociocraft';
  const fromEmail =
    smtpConfig?.fromEmail || process.env.SMTP_FROM_EMAIL || 'hello@sociocraft.in';

  await transporter.sendMail({
    from: `"${fromName}" <${fromEmail}>`,
    to: data.toName ? `"${data.toName}" <${data.to}>` : data.to,
    subject: data.subject,
    html: htmlWithTracking,
    text: data.text,
    attachments: data.attachments?.map((a) => ({
      filename: a.filename,
      content: a.content,
      contentType: a.contentType,
    })),
  });

  // Create or update email log
  if (data.leadId) {
    await prisma.emailLog.create({
      data: {
        leadId: data.leadId,
        campaignId: data.campaignId,
        subject: data.subject,
        status: EmailStatus.SENT,
        trackingId,
        sentAt: new Date(),
      },
    });

    // Log activity on lead
    await prisma.activity.create({
      data: {
        leadId: data.leadId,
        type: 'EMAIL_SENT',
        description: `Email sent: "${data.subject}"`,
        metadata: { subject: data.subject, campaignId: data.campaignId },
      },
    });
  }

  transporter.close();
}

/**
 * Track email open event via tracking pixel.
 */
export async function trackEmailOpen(trackingId: string): Promise<void> {
  const emailLog = await prisma.emailLog.findFirst({
    where: { trackingId },
  });

  if (emailLog && emailLog.status === EmailStatus.SENT) {
    await prisma.emailLog.update({
      where: { id: emailLog.id },
      data: {
        status: EmailStatus.OPENED,
        openedAt: new Date(),
      },
    });

    // Update pipeline stage if still EMAIL_SENT
    const lead = await prisma.lead.findUnique({
      where: { id: emailLog.leadId },
    });
    if (lead && lead.pipelineStage === 'EMAIL_SENT') {
      await prisma.lead.update({
        where: { id: emailLog.leadId },
        data: { pipelineStage: 'OPENED' },
      });

      await prisma.activity.create({
        data: {
          leadId: emailLog.leadId,
          type: 'EMAIL_OPENED',
          description: 'Lead opened an email',
        },
      });
    }
  }
}

/**
 * Send a test email to verify SMTP configuration.
 */
export async function sendTestEmail(
  to: string,
  smtpConfigId?: string
): Promise<void> {
  await sendEmailDirect({
    to,
    subject: '✅ SocioReach SMTP Test — Connection Successful',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #7C2D3A;">🎉 SMTP Configuration Working!</h2>
        <p>This is a test email from <strong>SocioReach CRM</strong> by Sociocraft.</p>
        <p>Your SMTP settings are configured correctly. You can now send outreach campaigns.</p>
        <hr style="border: 1px solid #F3C5CB;" />
        <p style="color: #666; font-size: 12px;">SocioReach CRM — Powered by Sociocraft</p>
      </div>
    `,
    smtpConfigId,
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default {
  queueEmail,
  processEmailQueue,
  sendEmailDirect,
  trackEmailOpen,
  sendTestEmail,
};

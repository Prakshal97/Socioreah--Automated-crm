/**
 * Follow-up Cron Job
 * Runs hourly to check and send scheduled follow-up emails
 */

import cron from 'node-cron';
import prisma from '../../shared/config/database';
import { sendEmailDirect } from '../smtp/email.service';
import { renderTemplate, buildTemplateData } from '../../shared/utils/templateEngine';

/**
 * Process pending follow-ups that are due.
 */
async function processFollowUps(): Promise<void> {
  const now = new Date();

  const dueFollowUps = await prisma.followUp.findMany({
    where: {
      status: 'PENDING',
      scheduledAt: { lte: now },
    },
    include: {
      lead: true,
      template: true,
    },
    take: 50, // Process max 50 per run
  });

  if (dueFollowUps.length === 0) return;

  console.log(`📧 Processing ${dueFollowUps.length} follow-ups...`);

  for (const followUp of dueFollowUps) {
    const { lead, template } = followUp;

    // Skip if lead has already replied
    if (lead.pipelineStage === 'REPLIED' || lead.pipelineStage === 'INTERESTED' ||
        lead.pipelineStage === 'MEETING_SCHEDULED' || lead.pipelineStage === 'WON') {
      await prisma.followUp.update({
        where: { id: followUp.id },
        data: { status: 'SKIPPED' },
      });
      continue;
    }

    try {
      const templateData = buildTemplateData(lead as unknown as Record<string, unknown>);
      const subject = template
        ? renderTemplate(template.subject, templateData)
        : `Follow-up ${followUp.sequenceNumber}: Quick check-in from Sociocraft`;
      const body = template
        ? renderTemplate(template.body, templateData)
        : `<p>Hi Dr. ${lead.doctorName},</p>
           <p>Just following up on my previous email about your digital marketing presence.</p>
           <p>Would you be open to a quick 15-minute call this week?</p>
           <p>Warm regards,<br>Divya Jain | 8169767685<br>Prakshal Jain | 9702404834<br>The Sociocraft Team</p>`;

      await sendEmailDirect({
        to: lead.email,
        toName: lead.doctorName,
        subject,
        html: body,
        leadId: lead.id,
        isFollowUp: true,
      } as Parameters<typeof sendEmailDirect>[0] & { isFollowUp?: boolean });

      await prisma.followUp.update({
        where: { id: followUp.id },
        data: { status: 'SENT', sentAt: now },
      });

      console.log(`✅ Follow-up ${followUp.sequenceNumber} sent to ${lead.email}`);
    } catch (error) {
      console.error(`❌ Failed to send follow-up to ${lead.email}:`, error);
    }
  }
}

/**
 * Check for leads that should be closed (no response after close days).
 */
async function closeUnresponsiveLeads(): Promise<void> {
  const fourteenDaysAgo = new Date(Date.now() - 14 * 86400000);

  // Find leads that received emails 14+ days ago with no response
  const unresponsiveLeads = await prisma.lead.findMany({
    where: {
      pipelineStage: { in: ['EMAIL_SENT', 'OPENED', 'CONTACTED'] },
      emailLogs: {
        some: {
          sentAt: { lte: fourteenDaysAgo },
          status: { notIn: ['REPLIED'] },
        },
      },
    },
    take: 20,
  });

  for (const lead of unresponsiveLeads) {
    await prisma.lead.update({
      where: { id: lead.id },
      data: { pipelineStage: 'LOST' },
    });

    await prisma.activity.create({
      data: {
        leadId: lead.id,
        type: 'STAGE_CHANGED',
        description: 'Lead automatically closed: no response after 14 days',
        metadata: { from: lead.pipelineStage, to: 'LOST', reason: 'auto_close' },
      },
    });
  }

  if (unresponsiveLeads.length > 0) {
    console.log(`📋 Auto-closed ${unresponsiveLeads.length} unresponsive leads`);
  }
}

/**
 * Start the follow-up cron job.
 * Runs every hour at minute 0.
 */
export function startFollowUpJob(): void {
  // Run every hour
  cron.schedule('0 * * * *', async () => {
    console.log('⏰ Running follow-up cron job...');
    try {
      await processFollowUps();
      await closeUnresponsiveLeads();
    } catch (error) {
      console.error('Follow-up cron job error:', error);
    }
  });

  console.log('✅ Follow-up cron job started (runs hourly)');
}

export default { startFollowUpJob };

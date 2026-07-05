/**
 * Campaign Service
 * Manages campaign creation, scheduling, and bulk email sending
 */

import prisma from '../../shared/config/database';
import { CampaignStatus } from '@prisma/client';
import { CreateCampaignDto } from '../../shared/types';
import { renderTemplate, buildTemplateData } from '../../shared/utils/templateEngine';
import { sendEmailDirect } from '../../infrastructure/smtp/email.service';
import { generateEmail } from '../ai/ai.service';

/**
 * Get all campaigns with summary stats.
 */
export async function getCampaigns(filters?: {
  status?: CampaignStatus;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const { page = 1, limit = 20, status, search } = filters || {};
  const skip = (page - 1) * limit;

  const where = {
    ...(status && { status }),
    ...(search && {
      OR: [
        { name: { contains: search } },
        { description: { contains: search } },
      ],
    }),
  };

  const [campaigns, total] = await Promise.all([
    prisma.campaign.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        template: { select: { id: true, name: true, subject: true } },
        createdBy: { select: { id: true, name: true } },
        _count: { select: { leads: true, emailLogs: true } },
      },
    }),
    prisma.campaign.count({ where }),
  ]);

  return { campaigns, total };
}

/**
 * Get a single campaign with full details.
 */
export async function getCampaignById(id: string) {
  const campaign = await prisma.campaign.findUnique({
    where: { id },
    include: {
      template: true,
      leads: {
        include: {
          lead: {
            select: {
              id: true,
              doctorName: true,
              clinicName: true,
              email: true,
              city: true,
            },
          },
        },
      },
      emailLogs: {
        orderBy: { createdAt: 'desc' },
        take: 100,
      },
      createdBy: { select: { id: true, name: true } },
    },
  });

  if (!campaign) throw new Error('Campaign not found');

  // Calculate stats
  const stats = {
    totalLeads: campaign.leads.length,
    sent: campaign.emailLogs.filter((l) =>
      ['SENT', 'DELIVERED', 'OPENED', 'CLICKED', 'REPLIED'].includes(l.status)
    ).length,
    opened: campaign.emailLogs.filter((l) => l.status === 'OPENED').length,
    replied: campaign.emailLogs.filter((l) => l.status === 'REPLIED').length,
    bounced: campaign.emailLogs.filter((l) => l.status === 'BOUNCED').length,
    openRate:
      campaign.emailLogs.length > 0
        ? Math.round(
            (campaign.emailLogs.filter((l) => l.status === 'OPENED').length /
              campaign.emailLogs.length) *
              100
          )
        : 0,
    replyRate:
      campaign.emailLogs.length > 0
        ? Math.round(
            (campaign.emailLogs.filter((l) => l.status === 'REPLIED').length /
              campaign.emailLogs.length) *
              100
          )
        : 0,
  };

  return { ...campaign, stats };
}

/**
 * Create a new campaign.
 */
export async function createCampaign(
  data: CreateCampaignDto,
  createdById?: string
) {
  const campaign = await prisma.campaign.create({
    data: {
      name: data.name,
      description: data.description,
      // Treat empty string as null — the DB FK requires null, not ""
      templateId: data.templateId || null,
      scheduledAt: data.scheduledAt,
      fromName: data.fromName,
      fromEmail: data.fromEmail,
      replyTo: data.replyTo,
      rateLimit: data.rateLimit || 50,
      followUpDays1: data.followUpDays1 || 3,
      followUpDays2: data.followUpDays2 || 7,
      closeDays: data.closeDays || 14,
      createdById,
    },
  });

  // Add leads to campaign
  if (data.leadIds && data.leadIds.length > 0) {
    await prisma.campaignLead.createMany({
      data: data.leadIds.map((leadId) => ({
        campaignId: campaign.id,
        leadId,
      })),
      skipDuplicates: true,
    });
  }

  return campaign;
}

/**
 * Send a campaign (immediately or scheduled).
 */
export async function sendCampaign(
  campaignId: string,
  smtpConfigId?: string
): Promise<{ sent: number; failed: number; errors: string[] }> {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      template: true,
      leads: { include: { lead: true } },
    },
  });

  if (!campaign) throw new Error('Campaign not found');
  // Template is OPTIONAL — if absent we AI-generate per lead below

  // Mark as running
  await prisma.campaign.update({
    where: { id: campaignId },
    data: { status: CampaignStatus.RUNNING, startedAt: new Date() },
  });

  let sent = 0;
  let failed = 0;
  const errors: string[] = [];

  for (const campaignLead of campaign.leads) {
    const { lead } = campaignLead;
    try {
      let subject: string;
      let body: string;

      if (campaignLead.customSubject && campaignLead.customBody) {
        // Already AI-generated and stored on this campaignLead
        const templateData = buildTemplateData(
          lead as unknown as Record<string, unknown>,
          campaign.fromName || undefined
        );
        subject = renderTemplate(campaignLead.customSubject, templateData);
        body    = renderTemplate(campaignLead.customBody,    templateData);

      } else if (campaign.template) {
        // Use selected template + substitute per-lead variables
        const templateData = buildTemplateData(
          lead as unknown as Record<string, unknown>,
          campaign.fromName || undefined
        );
        subject = renderTemplate(campaign.template.subject, templateData);
        body    = renderTemplate(campaign.template.body,    templateData);

      } else {
        // No template selected → AI-generate a unique email for this lead
        console.log(`🤖 AI generating email for ${lead.doctorName} (${lead.email})...`);
        const aiEmail = await generateEmail({
          doctorName:     lead.doctorName    || undefined,
          clinicName:     lead.clinicName    || undefined,
          city:           lead.city          || undefined,
          specialization: lead.specialization || undefined,
          website:        lead.website        || undefined,
          googleRating:   lead.googleRating   ? Number(lead.googleRating)   : undefined,
          reviews:        lead.reviews        ? Number(lead.reviews)        : undefined,
          tone: 'professional',
        });
        // CRITICAL: run renderTemplate to swap {{placeholders}} the AI wrote
        // with the actual lead values before sending
        const templateData = buildTemplateData(
          lead as unknown as Record<string, unknown>,
          campaign.fromName || undefined
        );
        subject = renderTemplate(aiEmail.subject, templateData);
        body    = renderTemplate(aiEmail.body,    templateData);
      }

      await sendEmailDirect({
        to: lead.email,
        toName: lead.doctorName,
        subject,
        html: body,
        leadId: lead.id,
        campaignId: campaign.id,
        smtpConfigId,
      });

      // Update lead stage to EMAIL_SENT
      await prisma.lead.update({
        where: { id: lead.id },
        data: { pipelineStage: 'EMAIL_SENT' },
      });

      // Mark campaign lead as sent
      await prisma.campaignLead.update({
        where: { id: campaignLead.id },
        data: { sentAt: new Date() },
      });

      // Schedule follow-ups
      await scheduleFollowUps(lead.id, campaign);

      sent++;

      // Rate limiting
      const delay = Math.ceil(3600000 / (campaign.rateLimit || 50));
      await sleep(Math.min(delay, 5000));
    } catch (error) {
      failed++;
      const errMsg = error instanceof Error ? error.message : 'Unknown error';
      console.error(`❌ Campaign email failed for ${lead.email}: ${errMsg}`);
      errors.push(`${lead.email}: ${errMsg}`);
    }
  }

  // Update campaign status
  await prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: CampaignStatus.COMPLETED,
      completedAt: new Date(),
    },
  });

  return { sent, failed, errors };
}

/**
 * Schedule follow-up emails for a lead in a campaign.
 */
async function scheduleFollowUps(
  leadId: string,
  campaign: { id: string; followUpDays1: number; followUpDays2: number; closeDays: number }
) {
  const now = new Date();

  const followUps = [
    {
      leadId,
      sequenceNumber: 1,
      scheduledAt: new Date(now.getTime() + campaign.followUpDays1 * 86400000),
      status: 'PENDING' as const,
    },
    {
      leadId,
      sequenceNumber: 2,
      scheduledAt: new Date(now.getTime() + campaign.followUpDays2 * 86400000),
      status: 'PENDING' as const,
    },
  ];

  await prisma.followUp.createMany({
    data: followUps,
    skipDuplicates: true,
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default { getCampaigns, getCampaignById, createCampaign, sendCampaign };

/**
 * Analytics Service
 * Computes dashboard metrics and chart data
 */

import prisma from '../../shared/config/database';
import { EmailStatus, PipelineStage } from '@prisma/client';

/**
 * Get the main dashboard overview metrics.
 */
export async function getDashboardOverview() {
  const today = new Date();
  const todayStart = new Date(today.setHours(0, 0, 0, 0));
  const todayEnd = new Date(today.setHours(23, 59, 59, 999));

  const [
    totalLeads,
    emailsSent,
    repliesReceived,
    interestedLeads,
    meetingsScheduled,
    followUpsDueToday,
    totalOpened,
    totalEmailsForRate,
  ] = await Promise.all([
    prisma.lead.count({ where: { status: 'ACTIVE' } }),
    prisma.emailLog.count({
      where: { status: { in: ['SENT', 'DELIVERED', 'OPENED', 'CLICKED', 'REPLIED'] } },
    }),
    prisma.emailLog.count({ where: { status: 'REPLIED' } }),
    prisma.lead.count({ where: { pipelineStage: 'INTERESTED' } }),
    prisma.lead.count({ where: { pipelineStage: 'MEETING_SCHEDULED' } }),
    prisma.followUp.count({
      where: {
        status: 'PENDING',
        scheduledAt: { gte: todayStart, lte: todayEnd },
      },
    }),
    prisma.emailLog.count({ where: { status: 'OPENED' } }),
    prisma.emailLog.count({
      where: { status: { in: ['SENT', 'DELIVERED', 'OPENED', 'CLICKED', 'REPLIED'] } },
    }),
  ]);

  const openRate =
    totalEmailsForRate > 0
      ? Math.round((totalOpened / totalEmailsForRate) * 100)
      : 0;
  const replyRate =
    totalEmailsForRate > 0
      ? Math.round((repliesReceived / totalEmailsForRate) * 100)
      : 0;
  const positiveReplyRate =
    repliesReceived > 0
      ? Math.round((interestedLeads / repliesReceived) * 100)
      : 0;

  return {
    totalLeads,
    emailsSent,
    repliesReceived,
    interestedLeads,
    meetingsScheduled,
    followUpsDueToday,
    openRate,
    replyRate,
    positiveReplyRate,
  };
}

/**
 * Get leads created per month for the last 12 months.
 */
export async function getLeadsPerMonth() {
  const months = [];
  const now = new Date();

  for (let i = 11; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const nextDate = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);

    const count = await prisma.lead.count({
      where: {
        createdAt: { gte: date, lt: nextDate },
      },
    });

    months.push({
      label: date.toLocaleString('default', { month: 'short', year: '2-digit' }),
      value: count,
      date: date.toISOString(),
    });
  }

  return months;
}

/**
 * Get emails sent per week for the last 8 weeks.
 */
export async function getEmailsPerWeek() {
  const weeks = [];
  const now = new Date();

  for (let i = 7; i >= 0; i--) {
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - i * 7);
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);

    const sent = await prisma.emailLog.count({
      where: {
        sentAt: { gte: weekStart, lt: weekEnd },
        status: { in: [EmailStatus.SENT, EmailStatus.DELIVERED, EmailStatus.OPENED] },
      },
    });

    const replied = await prisma.emailLog.count({
      where: {
        sentAt: { gte: weekStart, lt: weekEnd },
        status: EmailStatus.REPLIED,
      },
    });

    weeks.push({
      label: `Week ${8 - i}`,
      sent,
      replied,
      date: weekStart.toISOString(),
    });
  }

  return weeks;
}

/**
 * Get pipeline distribution — count of leads per stage.
 */
export async function getPipelineDistribution() {
  const stages = Object.values(PipelineStage);
  const results = await Promise.all(
    stages.map(async (stage) => ({
      stage,
      count: await prisma.lead.count({ where: { pipelineStage: stage, status: 'ACTIVE' } }),
    }))
  );

  return results;
}

/**
 * Get campaign performance metrics.
 */
export async function getCampaignPerformance() {
  const campaigns = await prisma.campaign.findMany({
    where: { status: { in: ['RUNNING', 'COMPLETED'] } },
    include: {
      _count: {
        select: { emailLogs: true, leads: true },
      },
      emailLogs: {
        select: { status: true },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });

  return campaigns.map((c) => ({
    id: c.id,
    name: c.name,
    totalLeads: c._count.leads,
    emailsSent: c.emailLogs.filter((l) =>
      ['SENT', 'DELIVERED', 'OPENED', 'REPLIED'].includes(l.status)
    ).length,
    opened: c.emailLogs.filter((l) => l.status === 'OPENED').length,
    replied: c.emailLogs.filter((l) => l.status === 'REPLIED').length,
    openRate:
      c.emailLogs.length > 0
        ? Math.round(
            (c.emailLogs.filter((l) => l.status === 'OPENED').length /
              c.emailLogs.length) *
              100
          )
        : 0,
  }));
}

/**
 * Get recent activities for the dashboard feed.
 */
export async function getRecentActivity(limit = 20) {
  return prisma.activity.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: {
      lead: {
        select: { id: true, doctorName: true, clinicName: true },
      },
      user: {
        select: { id: true, name: true, avatar: true },
      },
    },
  });
}

/**
 * Get upcoming follow-ups for the dashboard.
 */
export async function getUpcomingFollowUps(limit = 10) {
  const now = new Date();
  const threeDaysLater = new Date(now.getTime() + 3 * 86400000);

  return prisma.followUp.findMany({
    where: {
      status: 'PENDING',
      scheduledAt: { gte: now, lte: threeDaysLater },
    },
    orderBy: { scheduledAt: 'asc' },
    take: limit,
    include: {
      lead: {
        select: {
          id: true,
          doctorName: true,
          clinicName: true,
          email: true,
        },
      },
    },
  });
}

export default {
  getDashboardOverview,
  getLeadsPerMonth,
  getEmailsPerWeek,
  getPipelineDistribution,
  getCampaignPerformance,
  getRecentActivity,
  getUpcomingFollowUps,
};

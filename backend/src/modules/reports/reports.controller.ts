/**
 * Reports Controller
 * Generates exportable reports in Excel, CSV, and PDF formats
 */

import { Response, NextFunction } from 'express';
import * as XLSX from 'xlsx';
import { AuthenticatedRequest } from '../../shared/types';
import { sendError } from '../../shared/utils/response';
import prisma from '../../shared/config/database';

/**
 * Export leads as Excel or CSV.
 */
export async function exportLeads(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { format = 'xlsx', status, pipelineStage, assignedToId } = req.query as Record<string, string>;

    const leads = await prisma.lead.findMany({
      where: {
        ...(status && { status: status as never }),
        ...(pipelineStage && { pipelineStage: pipelineStage as never }),
        ...(assignedToId && { assignedToId }),
      },
      include: { assignedTo: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const rows = leads.map((lead) => ({
      'Doctor Name': lead.doctorName,
      'Clinic Name': lead.clinicName || '',
      'Specialization': lead.specialization || '',
      'Email': lead.email,
      'Phone': lead.phone || '',
      'WhatsApp': lead.whatsapp || '',
      'City': lead.city || '',
      'State': lead.state || '',
      'Website': lead.website || '',
      'Google Rating': lead.googleRating || '',
      'Reviews': lead.reviews || '',
      'Instagram': lead.instagram || '',
      'Status': lead.status,
      'Priority': lead.priority,
      'Pipeline Stage': lead.pipelineStage,
      'Lead Score': lead.leadScore || '',
      'Assigned To': lead.assignedTo?.name || '',
      'Created At': lead.createdAt.toLocaleDateString('en-IN'),
    }));

    if (format === 'csv') {
      const csvRows = rows.map((row) => Object.values(row).join(','));
      const headers = Object.keys(rows[0] || {}).join(',');
      const csv = [headers, ...csvRows].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="leads-export-${Date.now()}.csv"`);
      res.send(csv);
    } else {
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Leads');

      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="leads-export-${Date.now()}.xlsx"`);
      res.send(buffer);
    }
  } catch (error) { next(error); }
}

/**
 * Export campaign report.
 */
export async function exportCampaignReport(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { format = 'xlsx', campaignId } = req.query as Record<string, string>;

    const emailLogs = await prisma.emailLog.findMany({
      where: campaignId ? { campaignId } : {},
      include: {
        lead: { select: { doctorName: true, clinicName: true, email: true, city: true } },
        campaign: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const rows = emailLogs.map((log) => ({
      'Campaign': log.campaign?.name || 'N/A',
      'Doctor': log.lead.doctorName,
      'Clinic': log.lead.clinicName || '',
      'Email': log.lead.email,
      'City': log.lead.city || '',
      'Subject': log.subject || '',
      'Status': log.status,
      'Sent At': log.sentAt?.toLocaleString('en-IN') || '',
      'Opened At': log.openedAt?.toLocaleString('en-IN') || '',
      'Replied At': log.repliedAt?.toLocaleString('en-IN') || '',
    }));

    if (format === 'csv') {
      const csvRows = rows.map((row) => Object.values(row).join(','));
      const headers = Object.keys(rows[0] || {}).join(',');
      const csv = [headers, ...csvRows].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="campaign-report-${Date.now()}.csv"`);
      res.send(csv);
    } else {
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Campaign Report');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="campaign-report-${Date.now()}.xlsx"`);
      res.send(buffer);
    }
  } catch (error) { next(error); }
}

export async function getReportSummary(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const [leadStats, emailStats, campaignStats] = await Promise.all([
      prisma.lead.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      prisma.emailLog.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      prisma.campaign.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
    ]);

    res.json({ success: true, data: { leadStats, emailStats, campaignStats } });
  } catch (error) { next(error); }
}

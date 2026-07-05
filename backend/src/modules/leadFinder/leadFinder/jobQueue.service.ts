import { PrismaClient, JobStatus } from '@prisma/client';
import { WebsiteAnalysisService } from './websiteAnalysis.service';
import { SocialAnalysisService } from './socialAnalysis.service';
import { GoogleBusinessService } from './googleBusiness.service';
import { LeadScoreService } from './leadScore.service';
import { LeadAnalysisService } from './leadAnalysis.service';

const prisma = new PrismaClient();

export class JobQueueService {
  /**
   * Enqueues a full analysis job for a newly discovered lead
   */
  static async enqueueFullAnalysis(leadId: string): Promise<void> {
    await prisma.backgroundJob.create({
      data: {
        leadDiscoveryId: leadId,
        type: 'FULL_ANALYSIS',
        status: 'PENDING',
      },
    });

    // In a real robust system, this would be picked up by a separate worker process.
    // For this prototype, we'll just kick off the processing asynchronously right away.
    this.processPendingJobs().catch(console.error);
  }

  /**
   * Enqueues a deterministic enrichment job for a newly discovered lead
   */
  static async enqueueWebsiteStatusCheck(leadId: string): Promise<void> {
    const { EnrichmentQueue } = await import('../../../infrastructure/bullmq/queues');
    await EnrichmentQueue.add('check-website-status', { leadId });
  }

  static async enqueueEmailScrape(leadId: string): Promise<void> {
    const { EnrichmentQueue } = await import('../../../infrastructure/bullmq/queues');
    await EnrichmentQueue.add('scrape-email-if-website-exists', { leadId });
  }

  /**
   * Processes pending jobs
   */
  private static async processPendingJobs(): Promise<void> {
    // Prevent overlapping runs if we were using an interval, but here we just lock one job
    const job = await prisma.backgroundJob.findFirst({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
    });

    if (!job) return;

    // Lock job
    await prisma.backgroundJob.update({
      where: { id: job.id },
      data: { status: 'PROCESSING' },
    });

    try {
      if (job.type === 'FULL_ANALYSIS' && job.leadDiscoveryId) {
        const lead = await prisma.leadDiscovery.findUnique({ where: { id: job.leadDiscoveryId } });
        if (lead) {
          // Update lead status
          await prisma.leadDiscovery.update({
            where: { id: lead.id },
            data: { status: 'ANALYZING' }
          });

          // Run audits in parallel where possible
          await Promise.allSettled([
            lead.website ? WebsiteAnalysisService.auditWebsite(lead.id, lead.website) : Promise.resolve(),
            SocialAnalysisService.auditSocial(lead.id, lead.clinicName),
            GoogleBusinessService.auditGMB(lead.id, lead.clinicName),
          ]);

          // Run scoring (needs audit data)
          await LeadScoreService.calculateScore(lead.id);

          // Run AI Analysis (needs scoring and audit data)
          await LeadAnalysisService.analyzeLead(lead.id);
        }
      }

      await prisma.backgroundJob.update({
        where: { id: job.id },
        data: { status: 'COMPLETED' },
      });
      
      // Continue processing if there are more
      setTimeout(() => this.processPendingJobs(), 1000);
      
    } catch (error) {
      console.error(`Job ${job.id} failed:`, error);
      await prisma.backgroundJob.update({
        where: { id: job.id },
        data: { 
          status: 'FAILED',
          error: error instanceof Error ? error.message : 'Unknown error'
        },
      });
    }
  }
}

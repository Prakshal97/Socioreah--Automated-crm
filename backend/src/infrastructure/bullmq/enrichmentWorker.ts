import { Worker, Job } from 'bullmq';
import { redisConnection } from '../redis/connection';
import { PrismaClient } from '@prisma/client';
import axios from 'axios';
import { JobQueueService } from '../../modules/leadFinder/leadFinder/jobQueue.service';
import * as cheerio from 'cheerio';

const prisma = new PrismaClient();

export const enrichmentWorker = new Worker('EnrichmentQueue', async (job: Job) => {
  console.log(`Processing Enrichment Job ${job.id} - ${job.name}`);
  const { leadId } = job.data;

  const lead = await prisma.leadDiscovery.findUnique({ where: { id: leadId } });
  if (!lead) {
    throw new Error(`Lead ${leadId} not found`);
  }

  if (job.name === 'check-website-status') {
    if (!lead.website) {
      // No website, proceed to scoring or AI directly
      await JobQueueService.enqueueEmailScrape(lead.id);
      return { status: 'No website' };
    }

    try {
      // Check website status
      const response = await axios.get(lead.website, { timeout: 10000 });
      const html = response.data;
      
      const isWix = html.includes('wix.com');
      const isGoDaddy = html.includes('godaddy.com');
      const currentYear = new Date().getFullYear();
      
      let isOutdated = false;
      const copyrightMatch = html.match(/©\s*(20\d{2})/);
      if (copyrightMatch) {
        const year = parseInt(copyrightMatch[1], 10);
        if (year < currentYear - 3) {
          isOutdated = true;
        }
      }

      // If it's a very old copyright or looks like an unmaintained builder site
      if (isOutdated && (isWix || isGoDaddy)) {
        await prisma.leadDiscovery.update({
          where: { id: lead.id },
          data: { digitalMaturity: 10 } // basic score logic
        });
      }

      // Chain to next job
      await JobQueueService.enqueueEmailScrape(lead.id);
      return { status: 'Website checked' };

    } catch (error) {
      console.error(`Failed to fetch website ${lead.website}:`, error);
      // Website might be down
      await prisma.leadDiscovery.update({
        where: { id: lead.id },
        data: { website: null } // Treat as no website if we can't load it
      });
      await JobQueueService.enqueueEmailScrape(lead.id);
      return { status: 'Website fetch failed' };
    }
  }

  if (job.name === 'scrape-email-if-website-exists') {
    if (!lead.website) {
      // Explicitly nullify email if no website
      await prisma.leadDiscovery.update({
        where: { id: lead.id },
        data: { email: null }
      });
      // Here we would enqueue AI scoring
      return { status: 'No website, email nullified' };
    }

    try {
      // Bot blocking protection timeout 5s
      const response = await axios.get(lead.website, {
        timeout: 5000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });
      
      const html = response.data;
      const $ = cheerio.load(html);
      let foundEmail: string | null = null;
      
      $('a[href^="mailto:"]').each((i, el) => {
        const href = $(el).attr('href');
        if (href) {
          foundEmail = href.replace('mailto:', '').split('?')[0].trim();
        }
      });

      if (!foundEmail) {
        const emailRegex = /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/gi;
        const matches = html.match(emailRegex);
        if (matches && matches.length > 0) {
          foundEmail = matches[0];
        }
      }

      await prisma.leadDiscovery.update({
        where: { id: lead.id },
        data: { email: foundEmail }
      });

      // After enrichment, queue AI analysis or scoring
      await JobQueueService.enqueueFullAnalysis(lead.id);
      return { status: 'Email scraped', email: foundEmail };

    } catch (error) {
      console.log(`Email scrape failed/blocked for ${lead.website}. Setting to null.`);
      // Bot blocked or timeout -> gracefully set email to null
      await prisma.leadDiscovery.update({
        where: { id: lead.id },
        data: { email: null }
      });
      
      await JobQueueService.enqueueFullAnalysis(lead.id);
      return { status: 'Scrape failed, email nullified' };
    }
  }

  return { status: 'Unknown job type' };
}, { connection: redisConnection as any });

enrichmentWorker.on('completed', (job) => {
  console.log(`Enrichment Job ${job.id} completed!`);
});

enrichmentWorker.on('failed', (job, err) => {
  console.error(`Enrichment Job ${job?.id} failed with ${err.message}`);
});

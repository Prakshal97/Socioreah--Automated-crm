import { Queue, QueueOptions } from 'bullmq';
import { redisConnection } from '../redis/connection';

const queueOptions: QueueOptions = {
  connection: redisConnection as any,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: true,
    removeOnFail: false,
  },
};

// Queue Registry
export const DiscoveryQueue = new Queue('DiscoveryQueue', queueOptions);
export const WebsiteCrawlQueue = new Queue('WebsiteCrawlQueue', queueOptions);
export const SEOAnalysisQueue = new Queue('SEOAnalysisQueue', queueOptions);
export const AIAnalysisQueue = new Queue('AIAnalysisQueue', queueOptions);
export const ScoringQueue = new Queue('ScoringQueue', queueOptions);
export const ProposalQueue = new Queue('ProposalQueue', queueOptions);
export const EnrichmentQueue = new Queue('EnrichmentQueue', queueOptions);

console.log('✅ BullMQ Queues initialized');

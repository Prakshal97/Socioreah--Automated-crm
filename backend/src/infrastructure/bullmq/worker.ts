import { Worker, Job } from 'bullmq';
import { redisConnection } from '../redis/connection';

// Base Worker Setup for Discovery Queue as an example
export const discoveryWorker = new Worker('DiscoveryQueue', async (job: Job) => {
  console.log(`Processing Discovery Job ${job.id}`);
  
  // Job DAG logic will go here
  // e.g. Call Provider -> Save to DB -> Enqueue to WebsiteCrawlQueue
  
  return { success: true };
}, { connection: redisConnection as any });

discoveryWorker.on('completed', (job) => {
  console.log(`Job ${job.id} has completed!`);
});

discoveryWorker.on('failed', (job, err) => {
  console.error(`Job ${job?.id} has failed with ${err.message}`);
});

console.log('✅ BullMQ Workers initialized');

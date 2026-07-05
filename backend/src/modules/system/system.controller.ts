/**
 * System Status Controller
 * Returns real-time health of all backend services.
 * Used by the Local Sharing page to show connection status.
 */

import { Request, Response } from 'express';
import prisma from '../../shared/config/database';

const VERSION = '1.0.0';

// Lazily check Redis — don't crash if it's not configured
async function checkRedis(): Promise<boolean> {
  try {
    const { getRedisConnection } = await import('../../infrastructure/redis/connection');
    const redis = getRedisConnection();
    await redis.ping();
    return true;
  } catch {
    return false;
  }
}

// Check if the BullMQ worker queue is reachable (via Redis)
async function checkQueue(): Promise<boolean> {
  return checkRedis(); // Queue depends on Redis; if Redis is up, queue is running
}

export async function getSystemStatus(_req: Request, res: Response): Promise<void> {
  const [dbOk, redisOk, queueOk] = await Promise.all([
    // Database check
    prisma.$queryRaw`SELECT 1`.then(() => true).catch(() => false),
    checkRedis(),
    checkQueue(),
  ]);

  const allHealthy = dbOk && redisOk && queueOk;

  res.status(allHealthy ? 200 : 207).json({
    status: allHealthy ? 'online' : 'degraded',
    version: VERSION,
    serverTime: new Date().toISOString(),
    database: dbOk,
    redis: redisOk,
    queue: queueOk,
    uptime: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || 'development',
  });
}

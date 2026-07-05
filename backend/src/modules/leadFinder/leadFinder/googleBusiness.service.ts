import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class GoogleBusinessService {
  /**
   * Simulates fetching rich Google My Business profile data
   */
  static async auditGMB(leadId: string, clinicName: string | null): Promise<void> {
    if (!clinicName) return;

    await new Promise(resolve => setTimeout(resolve, 1500));

    // 85% of clinics have some GMB presence
    const hasGmb = Math.random() > 0.15;
    
    if (hasGmb) {
      await prisma.googleBusinessAudit.create({
        data: {
          leadDiscoveryId: leadId,
          rating: Number((Math.random() * (5.0 - 3.0) + 3.0).toFixed(1)), // 3.0 to 5.0
          reviewsCount: Math.floor(Math.random() * 500) + 5,
          openingHours: 'Mon-Sat: 10:00 AM - 8:00 PM',
          businessCategory: 'Medical Clinic',
          photosCount: Math.floor(Math.random() * 20),
          questionsAnswered: Math.floor(Math.random() * 5),
          claimed: Math.random() > 0.4, // 60% chance it's claimed
        },
      });
    }
  }
}

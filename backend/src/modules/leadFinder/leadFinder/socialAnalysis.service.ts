import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class SocialAnalysisService {
  /**
   * Simulates finding and auditing social media profiles
   */
  static async auditSocial(leadId: string, clinicName: string | null): Promise<void> {
    if (!clinicName) return;

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Determine if they even have social media (randomized for mock)
    const hasInstagram = Math.random() > 0.4; // 60% chance they have Instagram
    const hasFacebook = Math.random() > 0.3; // 70% chance they have Facebook

    // Generate random mock stats
    const instagramFollowers = hasInstagram ? Math.floor(Math.random() * 5000) + 100 : null;
    const instagramPosts = hasInstagram ? Math.floor(Math.random() * 300) + 10 : null;
    
    // Simulate last active date (anywhere from today to 6 months ago)
    const daysAgo = Math.floor(Math.random() * 180);
    const lastActive = hasInstagram ? new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000) : null;

    const facebookFollowers = hasFacebook ? Math.floor(Math.random() * 8000) + 200 : null;

    if (hasInstagram || hasFacebook) {
      await prisma.socialAudit.create({
        data: {
          leadDiscoveryId: leadId,
          instagramFollowers,
          instagramFollowing: hasInstagram ? Math.floor(Math.random() * 1000) + 50 : null,
          instagramPosts,
          instagramEngagement: hasInstagram ? Number((Math.random() * 5).toFixed(2)) : null,
          instagramLastActive: lastActive,
          instagramBio: hasInstagram ? `Official Instagram of ${clinicName}. Book your appointments today!` : null,
          facebookFollowers,
          facebookRecentActivity: hasFacebook ? (daysAgo < 30 ? 'Active' : 'Inactive') : null,
        },
      });
    }
  }
}

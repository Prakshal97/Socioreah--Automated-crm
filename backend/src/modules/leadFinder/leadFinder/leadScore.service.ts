import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class LeadScoreService {
  /**
   * Calculates the overall lead score and digital maturity for a prospect
   */
  static async calculateScore(leadId: string): Promise<void> {
    const lead = await prisma.leadDiscovery.findUnique({
      where: { id: leadId },
      include: {
        websiteAudits: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        socialAudit: true,
        googleAudit: true,
      },
    });

    if (!lead) throw new Error('Lead not found');

    const rules = await prisma.leadScoringRule.findMany({
      where: { enabled: true },
    });

    let score = 0;
    let digitalMaturity = 0;
    const matchedRules: string[] = [];
    const reasons: string[] = [];

    // Apply Website Rules
    const latestWebsiteAudit = lead.websiteAudits[0];
    if (lead.website || latestWebsiteAudit) {
      this.applyRule(rules, 'HAS_WEBSITE', () => true, matchedRules, reasons);
      
      if (latestWebsiteAudit) {
        if (latestWebsiteAudit.ssl) this.applyRule(rules, 'HAS_SSL', () => true, matchedRules, reasons);
        else this.applyRule(rules, 'NO_SSL', () => true, matchedRules, reasons);

        if (latestWebsiteAudit.responsive) this.applyRule(rules, 'MOBILE_RESPONSIVE', () => true, matchedRules, reasons);
      }
    } else {
      this.applyRule(rules, 'NO_WEBSITE', () => true, matchedRules, reasons);
    }

    // Apply Social Rules
    if (lead.socialAudit) {
      if (lead.socialAudit.instagramFollowers !== null) this.applyRule(rules, 'HAS_INSTAGRAM', () => true, matchedRules, reasons);
      if (lead.socialAudit.facebookFollowers !== null) this.applyRule(rules, 'HAS_FACEBOOK', () => true, matchedRules, reasons);
      
      const lastActive = lead.socialAudit.instagramLastActive;
      if (lastActive && (Date.now() - new Date(lastActive).getTime()) < 30 * 24 * 60 * 60 * 1000) {
        this.applyRule(rules, 'ACTIVE_SOCIAL', () => true, matchedRules, reasons);
      }
    }

    // Apply GMB Rules
    if (lead.googleAudit || lead.googleRating) {
      const rating = lead.googleAudit?.rating ?? lead.googleRating;
      const reviews = lead.googleAudit?.reviewsCount ?? lead.reviews;

      if (rating && rating > 4.5) this.applyRule(rules, 'HIGH_GOOGLE_RATING', () => true, matchedRules, reasons);
      if (rating && rating < 3.5) this.applyRule(rules, 'LOW_GOOGLE_RATING', () => true, matchedRules, reasons);

      if (reviews && reviews > 100) this.applyRule(rules, 'MANY_REVIEWS', () => true, matchedRules, reasons);
      if (reviews && reviews < 10) this.applyRule(rules, 'FEW_REVIEWS', () => true, matchedRules, reasons);
    }

    // Tally up the score
    matchedRules.forEach(condition => {
      const rule = rules.find(r => r.condition === condition);
      if (rule) {
        score += rule.weight;
        // Simple logic for digital maturity (0-100 scale): Add positive weights, cap at 100
        if (rule.weight > 0) {
          digitalMaturity += (rule.weight * 2); // Multiplier for visual scale
        }
      }
    });

    digitalMaturity = Math.min(100, Math.max(0, digitalMaturity));
    // Base score is 50, modify based on rules. Max 100, min 0
    score = Math.min(100, Math.max(0, 50 + score)); 
    
    // Auto-determine if email ready
    const emailReady = score >= 40; // If they have some issues (low digital maturity) but are a real business
    const emailReadyReason = emailReady ? 'Sufficient data found' : 'Insufficient data to craft a compelling pitch';

    await prisma.$transaction([
      prisma.leadDiscovery.update({
        where: { id: leadId },
        data: {
          leadScore: score,
          digitalMaturity,
          emailReady,
          emailReadyReason,
        },
      }),
      prisma.leadScoreHistory.create({
        data: {
          leadDiscoveryId: leadId,
          leadScore: score,
          digitalMaturity,
          reason: reasons.join('. '),
        },
      }),
    ]);
  }

  private static applyRule(
    rules: { condition: string, weight: number, description: string | null }[],
    condition: string,
    evaluator: () => boolean,
    matchedRules: string[],
    reasons: string[]
  ) {
    if (evaluator()) {
      const rule = rules.find(r => r.condition === condition);
      if (rule) {
        matchedRules.push(condition);
        if (rule.description) reasons.push(rule.description);
      }
    }
  }
}

import { PrismaClient } from '@prisma/client';
import { getOpenAIClient, getOpenAIConfig } from '../../../shared/config/openai';
import { z } from 'zod';

const prisma = new PrismaClient();

const AnalysisSchema = z.object({
  closingProbability: z.number().min(0).max(100),
  potentialLtv: z.number(),
  insights: z.string(),
  recommendation: z.string(),
  bestHook: z.string(),
  bestCta: z.string(),
  emailDifficulty: z.string(),
  suggestedServices: z.array(z.string()),
  revenueBreakdown: z.record(z.number()),
});

export class LeadAnalysisService {
  /**
   * Generates a deep AI analysis of the lead
   */
  static async analyzeLead(leadId: string): Promise<void> {
    const lead = await prisma.leadDiscovery.findUnique({
      where: { id: leadId },
      include: {
        websiteAudits: { orderBy: { createdAt: 'desc' }, take: 1 },
        socialAudit: true,
        googleAudit: true,
      },
    });

    if (!lead) throw new Error('Lead not found');

    const client = await getOpenAIClient();
    const config = await getOpenAIConfig();

    const websiteAudit = lead.websiteAudits[0];
    
    // Construct context for the AI
    const context = `
System: You are scoring a lead using ONLY the data provided below.
CRITICAL RULES:
1. Do not invent, guess, or fill in any field not present in the input.
2. If a field is null or missing, treat its absence as a positive signal (e.g. missing website = opportunity), never as missing data to fabricate.
3. You must stick strictly to facts in the input. Do not mention fake names, fake emails, or placeholder data.

Analyze this healthcare provider as a potential client for our digital marketing agency (Sociocraft).
We offer SEO, Social Media Management, Website Development, and Patient Acquisition.

Doctor: ${lead.doctorName}
Clinic: ${lead.clinicName || 'Not specified'}
Specialization: ${lead.specialization || 'Not specified'}
Location: ${lead.city || 'Not specified'}, ${lead.state || 'Not specified'}

Website Status: ${lead.website ? 'Has website (' + lead.website + ')' : 'No website'}
${websiteAudit ? `Website Mobile Responsive: ${websiteAudit.responsive}
Website SSL: ${websiteAudit.ssl}
Website SEO Quality: ${websiteAudit.seoQuality}` : ''}

Email Status: ${lead.email ? 'Found (' + lead.email + ')' : 'No email found'}

Social Media:
Instagram Followers: ${lead.socialAudit?.instagramFollowers ?? 'None'}
Facebook Followers: ${lead.socialAudit?.facebookFollowers ?? 'None'}

Google Business Profile:
Rating: ${lead.googleRating ?? lead.googleAudit?.rating ?? 'None'}
Reviews: ${lead.reviews ?? lead.googleAudit?.reviewsCount ?? 'None'}
`;

    const prompt = `
${context}

Based on the above data, provide a detailed analysis in JSON format ONLY:
{
  "closingProbability": <float 0-100, e.g., 75.5>,
  "potentialLtv": <estimated Lifetime Value in INR, e.g., 150000>,
  "insights": "A paragraph explaining the core issues and why they need our help. Ground this ONLY in the facts provided.",
  "recommendation": "Excellent Prospect | Good Prospect | Average | Skip",
  "bestHook": "One sentence personalized hook to grab their attention based on their weak points",
  "bestCta": "One sentence call to action for the email",
  "emailDifficulty": "Easy | Medium | Hard",
  "suggestedServices": ["SEO", "Website Rebuild", "Social Media"],
  "revenueBreakdown": { "website": 50000, "seo": 20000, "social": 15000 }
}
`;

    let attempt = 0;
    const maxRetries = 2;
    let success = false;
    let data: z.infer<typeof AnalysisSchema> | null = null;

    while (attempt <= maxRetries && !success) {
      try {
        const response = await client.chat.completions.create({
          model: config.model,
          max_tokens: 600,
          messages: [{ role: 'user', content: prompt }],
          response_format: { type: 'json_object' },
        });

        const content = response.choices[0]?.message?.content;
        if (!content) throw new Error('No response from AI');

        const parsedJson = JSON.parse(content);
        data = AnalysisSchema.parse(parsedJson); // validates that the output matches the schema and has no arbitrary fields injected
        
        // Additional business logic checks: ensure it didn't hallucinate an email if it was null
        if (!lead.email && data.bestHook.toLowerCase().includes('@')) {
          throw new Error('AI hallucinated an email in the hook');
        }

        success = true;
      } catch (error) {
        console.error(`AI analysis attempt ${attempt + 1} failed:`, error);
        attempt++;
      }
    }

    if (success && data) {
      await prisma.leadAnalysis.create({
        data: {
          leadDiscoveryId: leadId,
          closingProbability: data.closingProbability,
          potentialLtv: data.potentialLtv,
          insights: data.insights,
          recommendation: data.recommendation,
          bestHook: data.bestHook,
          bestCta: data.bestCta,
          emailDifficulty: data.emailDifficulty,
          suggestedServices: data.suggestedServices,
          revenueBreakdown: data.revenueBreakdown,
        },
      });
      
      // Update the main lead status
      await prisma.leadDiscovery.update({
        where: { id: leadId },
        data: { status: 'ANALYZED' }
      });
    } else {
      // Terminal state: failed validation 3 times
      console.warn(`Lead ${leadId} AI analysis failed validation after 3 attempts. Setting to manual review.`);
      
      await prisma.leadAnalysis.create({
        data: {
          leadDiscoveryId: leadId,
          insights: 'Failed to generate reliable AI insights without hallucinating facts. Needs manual review.',
          recommendation: 'Skip',
          bestHook: 'Manual review required.',
          bestCta: 'N/A',
        },
      });
      
      await prisma.leadDiscovery.update({
        where: { id: leadId },
        data: { 
          status: 'SKIPPED',
          leadScore: null // explicit nullify
        }
      });
    }
  }
}

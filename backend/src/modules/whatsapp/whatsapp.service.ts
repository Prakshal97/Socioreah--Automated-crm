/**
 * WhatsApp Service
 * AI-powered WhatsApp message generator using Click-to-WhatsApp strategy.
 * Implements a provider abstraction for future API integrations (Twilio, WATI, etc.)
 */

import prisma from '../../shared/config/database';
import { getOpenAIClient, getOpenAIConfig } from '../../shared/config/openai';
import {
  GenerateWhatsAppDto,
  BulkGenerateWhatsAppDto,
  GeneratedWhatsApp,
  WhatsAppAnalytics,
} from '../../shared/types';

// ─── Provider Abstraction ──────────────────────────────────────────────────────

export interface WhatsAppProvider {
  generate(leadId: string, options: GenerateWhatsAppDto): Promise<GeneratedWhatsApp>;
  openUrl(messageId: string): Promise<string>; // Returns wa.me URL
  confirmSent(messageId: string): Promise<void>;
  status(messageId: string): Promise<string>;
}

// ─── Phone Normalization ───────────────────────────────────────────────────────

/**
 * Convert any Indian phone number format to E.164 (919876543210).
 * Handles: spaces, hyphens, +91, 0, parens.
 */
export function normalizePhone(raw: string): string {
  // Strip everything except digits and leading +
  let clean = raw.replace(/[\s\-().]/g, '');

  // Remove leading +
  if (clean.startsWith('+')) clean = clean.slice(1);

  // Remove leading 0
  if (clean.startsWith('0')) clean = clean.slice(1);

  // If it's a 10-digit Indian number, prepend 91
  if (clean.length === 10 && !clean.startsWith('91')) {
    clean = '91' + clean;
  }

  return clean;
}

/**
 * Build the wa.me Click-to-WhatsApp URL with encoded message.
 */
export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizePhone(phone);
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${normalized}?text=${encoded}`;
}

// ─── Lead Context Builder ──────────────────────────────────────────────────────

async function buildLeadContext(leadId: string): Promise<{
  contextString: string;
  phone: string;
  doctorName: string;
}> {
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: {
      activities: { orderBy: { createdAt: 'desc' }, take: 5 },
    },
  });

  if (!lead) throw new Error('Lead not found');

  const phone = lead.whatsapp || lead.phone || '';
  if (!phone) throw new Error('This lead has no phone or WhatsApp number');

  const lines: string[] = [];

  // Core identity
  lines.push(`Doctor Name: ${lead.doctorName}`);
  if (lead.clinicName) lines.push(`Clinic Name: ${lead.clinicName}`);
  if (lead.specialization) lines.push(`Specialization: ${lead.specialization}`);
  if (lead.city) lines.push(`City: ${lead.city}`);
  if (lead.state) lines.push(`State: ${lead.state}`);

  // Online presence — critical for personalization logic
  if (lead.website) {
    lines.push(`Website: ${lead.website} (Has a website)`);
  } else {
    lines.push(`Website: NONE — The doctor has no website. This is a major missed opportunity.`);
  }

  if (lead.googleRating) {
    lines.push(`Google Rating: ${lead.googleRating}/5 with ${lead.reviews || 0} reviews`);
    if ((lead.reviews || 0) >= 100) {
      lines.push(`Review Insight: High review count — strong credibility signal worth mentioning.`);
    } else if ((lead.reviews || 0) < 20) {
      lines.push(`Review Insight: Very few reviews — opportunity to mention growing online trust.`);
    }
  } else {
    lines.push(`Google: Not listed on Google Maps or no visible rating.`);
  }

  if (lead.instagram) {
    lines.push(`Instagram: @${lead.instagram} (Has Instagram presence)`);
  } else {
    lines.push(`Instagram: No Instagram presence found.`);
  }

  // Scores
  if (lead.websiteScore !== null && lead.websiteScore !== undefined) {
    lines.push(`Website Score: ${lead.websiteScore}/100`);
  }
  if (lead.seoScore !== null && lead.seoScore !== undefined) {
    lines.push(`SEO Score: ${lead.seoScore}/100`);
  }
  if (lead.socialScore !== null && lead.socialScore !== undefined) {
    lines.push(`Social Media Score: ${lead.socialScore}/100`);
  }
  if (lead.leadScore !== null && lead.leadScore !== undefined) {
    lines.push(`Lead Opportunity Score: ${lead.leadScore}/100`);
  }

  // Notes
  if (lead.notes) {
    lines.push(`CRM Notes: ${lead.notes}`);
  }

  // Previous activities summary
  const prevActivities = lead.activities
    .filter((a) =>
      a.type === 'EMAIL_SENT' ||
      a.type === 'EMAIL_REPLIED' ||
      a.type === 'CALL_LOGGED' ||
      a.type === 'MEETING_SCHEDULED'
    )
    .slice(0, 3);

  if (prevActivities.length > 0) {
    lines.push(`Previous Outreach: ${prevActivities.map((a) => a.type.replace('_', ' ')).join(', ')}`);
  } else {
    lines.push(`Previous Outreach: First time reaching out — no prior contact.`);
  }

  // Tags
  if (lead.tags) {
    const tags = Array.isArray(lead.tags)
      ? lead.tags
      : (typeof lead.tags === 'string' ? JSON.parse(lead.tags) : []);
    if (tags.length > 0) lines.push(`Tags: ${tags.join(', ')}`);
  }

  return { contextString: lines.join('\n'), phone, doctorName: lead.doctorName };
}

// ─── Tone Instructions ─────────────────────────────────────────────────────────

const TONE_INSTRUCTIONS: Record<string, string> = {
  professional: 'Professional yet approachable. Not stiff, not overly casual.',
  friendly: 'Warm and conversational. Like a message from someone they know.',
  formal: 'Formal and respectful. Proper language, no contractions.',
  short: 'Very short. Under 80 words. Get to the point fast.',
};

// ─── AI Message Generator ──────────────────────────────────────────────────────

async function generateAIMessage(
  contextString: string,
  doctorName: string,
  tone: string,
  customInstructions: string,
  enableEmoji: boolean
): Promise<string> {
  const client = await getOpenAIClient();
  const config = await getOpenAIConfig();

  const toneGuide = TONE_INSTRUCTIONS[tone] || TONE_INSTRUCTIONS.professional;

  const systemPrompt = `You are a skilled outreach specialist for Sociocraft, a digital marketing agency focused on healthcare practices.
You write highly personalized WhatsApp messages to doctors and clinic owners.
Your messages feel human-written, never robotic or AI-generated.
You never use generic templates.
You always find ONE specific, genuine hook about this particular doctor/clinic.`;

  const userPrompt = `Write a WhatsApp outreach message for this lead:

${contextString}

TONE: ${toneGuide}

RULES (CRITICAL):
- Length: 80 to 140 words. Not a word more.
- ${enableEmoji ? 'You MAY use 1-2 relevant emojis sparingly.' : 'Do NOT use any emojis.'}
- Never sound like a template or AI.
- Never say "I hope this message finds you well" or any generic opener.
- Open with something specific you noticed about THEM (their clinic, rating, website, city, etc.)
- Reference at least one specific data point (rating, reviews, website absence, city, etc.)
- Mention Sociocraft and our digital marketing services naturally.
- End with a soft call-to-action — a quick 10-minute chat, not a hard sell.
- Sign off as: "Prakshal Jain | Sociocraft | 9702404834"
- Write the full message text only. No subject line. No JSON. Just the message.
${customInstructions ? `\nAdditional instructions from the sales team: ${customInstructions}` : ''}

PERSONALIZATION LOGIC (pick the most relevant angle):
- No website → Talk about missing online patients, appointment bookings
- Poor/no SEO → Mention Google visibility, showing up when patients search
- High reviews (100+) → Mention credibility, leveraging that trust online
- Few reviews → Mention building online reputation
- No Instagram → Mention patient education, brand presence on social media
- Has website but no SEO → Website not getting found on Google
- New clinic → Focus on building brand identity from the start
- Established clinic → Focus on scaling, reaching more patients

Output ONLY the WhatsApp message text. No quotes, no labels, no formatting.`;

  const response = await client.chat.completions.create({
    model: config.model,
    temperature: 0.85, // Slightly higher for variety
    max_tokens: 300,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });

  const message = response.choices[0]?.message?.content?.trim();
  if (!message) throw new Error('AI did not return a message. Please try again.');

  return message;
}

// ─── ClickToWhatsAppProvider ───────────────────────────────────────────────────

export class ClickToWhatsAppProvider implements WhatsAppProvider {
  async generate(leadId: string, options: GenerateWhatsAppDto): Promise<GeneratedWhatsApp> {
    const { tone = 'professional', customInstructions = '', enableEmoji = false, } = options;

    const { contextString, phone, doctorName } = await buildLeadContext(leadId);
    const message = await generateAIMessage(contextString, doctorName, tone, customInstructions, enableEmoji);
    const phoneNorm = normalizePhone(phone);
    const waUrl = buildWhatsAppUrl(phone, message);

    // Persist to DB
    const record = await prisma.whatsAppMessage.create({
      data: {
        leadId,
        generatedMessage: message,
        status: 'GENERATED',
        tone,
        phoneUsed: phoneNorm,
        waUrl,
      },
    });

    // Log activity
    await prisma.activity.create({
      data: {
        leadId,
        type: 'WHATSAPP_GENERATED',
        description: `WhatsApp message generated (${tone} tone)`,
        metadata: { messageId: record.id, tone },
      },
    });

    return {
      id: record.id,
      message,
      phoneUsed: phoneNorm,
      waUrl,
      characterCount: message.length,
      wordCount: message.split(/\s+/).length,
    };
  }

  async openUrl(messageId: string): Promise<string> {
    const record = await prisma.whatsAppMessage.findUnique({ where: { id: messageId } });
    if (!record) throw new Error('Message not found');

    await prisma.whatsAppMessage.update({
      where: { id: messageId },
      data: { status: 'OPENED', openedAt: new Date() },
    });

    await prisma.activity.create({
      data: {
        leadId: record.leadId,
        type: 'WHATSAPP_OPENED',
        description: 'WhatsApp opened in app',
        metadata: { messageId },
      },
    });

    return record.waUrl || '';
  }

  async confirmSent(messageId: string): Promise<void> {
    const record = await prisma.whatsAppMessage.findUnique({ where: { id: messageId } });
    if (!record) throw new Error('Message not found');

    await prisma.whatsAppMessage.update({
      where: { id: messageId },
      data: { status: 'CONFIRMED', sentConfirmedAt: new Date() },
    });

    await prisma.activity.create({
      data: {
        leadId: record.leadId,
        type: 'WHATSAPP_SEND_CONFIRMED',
        description: 'Salesperson confirmed WhatsApp message was sent manually',
        metadata: { messageId },
      },
    });
  }

  async status(messageId: string): Promise<string> {
    const record = await prisma.whatsAppMessage.findUnique({ where: { id: messageId } });
    return record?.status || 'NOT_FOUND';
  }
}

// ─── Singleton Provider ────────────────────────────────────────────────────────

const provider = new ClickToWhatsAppProvider();

// ─── Exported Service Functions ────────────────────────────────────────────────

export async function generateWhatsAppMessage(
  data: GenerateWhatsAppDto,
  userId?: string
): Promise<GeneratedWhatsApp> {
  const result = await provider.generate(data.leadId, data);

  // Attach createdBy
  if (userId && result.id) {
    await prisma.whatsAppMessage.update({
      where: { id: result.id },
      data: { createdById: userId },
    });
  }

  return result;
}

export async function bulkGenerateWhatsApp(
  data: BulkGenerateWhatsAppDto,
  userId?: string
): Promise<{ leadId: string; result?: GeneratedWhatsApp; error?: string }[]> {
  const results = [];

  for (const leadId of data.leadIds) {
    try {
      const result = await generateWhatsAppMessage({ ...data, leadId }, userId);
      results.push({ leadId, result });
    } catch (err) {
      results.push({
        leadId,
        error: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }

  return results;
}

export async function markOpened(messageId: string): Promise<string> {
  return provider.openUrl(messageId);
}

export async function markCopied(messageId: string): Promise<void> {
  const record = await prisma.whatsAppMessage.findUnique({ where: { id: messageId } });
  if (!record) return;

  await prisma.activity.create({
    data: {
      leadId: record.leadId,
      type: 'WHATSAPP_COPIED',
      description: 'WhatsApp message copied to clipboard',
      metadata: { messageId },
    },
  });
}

export async function markSentConfirmed(messageId: string): Promise<void> {
  return provider.confirmSent(messageId);
}

export async function updateReplyStatus(
  messageId: string,
  replyStatus: string,
  userId?: string
): Promise<void> {
  const record = await prisma.whatsAppMessage.findUnique({ where: { id: messageId } });
  if (!record) throw new Error('Message not found');

  await prisma.whatsAppMessage.update({
    where: { id: messageId },
    data: { replyStatus: replyStatus as never, status: 'REPLIED' },
  });

  await prisma.activity.create({
    data: {
      leadId: record.leadId,
      type: 'WHATSAPP_REPLIED',
      description: `WhatsApp reply status: ${replyStatus.replace('_', ' ')}`,
      metadata: { messageId, replyStatus },
      userId,
    },
  });
}

export async function getMessagesByLead(leadId: string) {
  return prisma.whatsAppMessage.findMany({
    where: { leadId },
    orderBy: { createdAt: 'desc' },
    include: {
      createdBy: { select: { id: true, name: true, avatar: true } },
    },
  });
}

export async function getWhatsAppAnalytics(): Promise<WhatsAppAnalytics> {
  const [total, opened, confirmed, replied, interested, meetings] = await Promise.all([
    prisma.whatsAppMessage.count(),
    prisma.whatsAppMessage.count({ where: { status: { in: ['OPENED', 'CONFIRMED', 'REPLIED'] } } }),
    prisma.whatsAppMessage.count({ where: { status: { in: ['CONFIRMED', 'REPLIED'] } } }),
    prisma.whatsAppMessage.count({ where: { status: 'REPLIED' } }),
    prisma.whatsAppMessage.count({ where: { replyStatus: 'INTERESTED' } }),
    prisma.whatsAppMessage.count({ where: { replyStatus: 'MEETING_BOOKED' } }),
  ]);

  return {
    totalGenerated: total,
    totalOpened: opened,
    totalConfirmed: confirmed,
    totalReplied: replied,
    totalInterested: interested,
    totalMeetings: meetings,
    openRate: total > 0 ? Math.round((opened / total) * 100) : 0,
    confirmRate: total > 0 ? Math.round((confirmed / total) * 100) : 0,
    replyRate: total > 0 ? Math.round((replied / total) * 100) : 0,
    conversionRate: total > 0 ? Math.round((meetings / total) * 100) : 0,
  };
}

export default {
  generateWhatsAppMessage,
  bulkGenerateWhatsApp,
  markOpened,
  markCopied,
  markSentConfirmed,
  updateReplyStatus,
  getMessagesByLead,
  getWhatsAppAnalytics,
};

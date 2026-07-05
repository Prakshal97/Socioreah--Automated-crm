/**
 * OpenAI Client Configuration
 * Initializes the OpenAI client with the API key from environment or database settings.
 * Now dynamically supports Groq API keys!
 */

import OpenAI from 'openai';
import prisma from './database';

let openaiClient: OpenAI | null = null;

/**
 * Get the OpenAI client, initializing it if not already done.
 * Prioritizes database config over environment variable.
 */
export async function getOpenAIClient(): Promise<OpenAI> {
  // Try to get config from database first
  const config = await prisma.openAIConfig.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
  });

  const apiKey = config?.apiKey || process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error(
      'API key not configured. Please set it in Settings.'
    );
  }

  const isGroq = apiKey.startsWith('gsk_');

  return new OpenAI({ 
    apiKey,
    baseURL: isGroq ? 'https://api.groq.com/openai/v1' : undefined
  });
}

/**
 * Get the active AI configuration from database with defaults.
 */
export async function getOpenAIConfig() {
  const config = await prisma.openAIConfig.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
  });

  const apiKey = config?.apiKey || process.env.OPENAI_API_KEY || '';
  const isGroq = apiKey.startsWith('gsk_');
  const defaultModel = isGroq ? 'llama-3.1-8b-instant' : 'gpt-4o-mini';

  let model = config?.model || defaultModel;
  // If they switched to a Groq key but the DB still has a GPT model saved, auto-correct it
  if (isGroq && model.includes('gpt')) {
    model = 'llama-3.1-8b-instant';
  } else if (!isGroq && model.includes('llama')) {
    model = 'gpt-4o-mini';
  }

  return {
    model,
    temperature: config?.temperature ?? 0.7,
    maxTokens: config?.maxTokens || 1000,
    systemPrompt:
      config?.systemPrompt ||
      `You are an expert healthcare digital marketing specialist at Sociocraft, a premier digital marketing agency.
Your task is to write highly personalized, professional cold outreach emails to doctors and clinic owners.
We do NOT just build websites—we provide comprehensive digital marketing services including SEO, Social Media Management, Paid Ads (Google/Meta), Branding, and Patient Acquisition.
The emails should highlight specific digital marketing and growth opportunities for their practice based on the provided information.
Keep emails concise, personalized, and focused on value proposition and generating more patient bookings.
Always end with a clear call-to-action.
IMPORTANT: Do NOT use placeholders like [Your Name] in the signature. Always sign off the email with the following signature exactly:

Warm regards,
Divya Jain | 8169767685
Prakshal Jain | 9702404834
The Sociocraft Team
SUBJECT LINE GUIDELINES: Make the email subject line extremely catchy, curiosity-inducing, and optimized for high open rates. Avoid boring or generic subject lines. Model them after these examples:
- "Your next patient is probably searching on Google right now" (Highly recommended)
- "3 growth opportunities I noticed for [Clinic Name]"
- "Is [Clinic Name] missing patients online?"
- "A quick idea for growing your practice"`,
  };
}

export default { getOpenAIClient, getOpenAIConfig };

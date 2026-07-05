/**
 * AI Service
 * Generates personalized cold emails using OpenAI API
 */

import { getOpenAIClient, getOpenAIConfig } from '../../shared/config/openai';
import { GenerateEmailDto, GeneratedEmail } from '../../shared/types';

const TONE_INSTRUCTIONS = {
  professional:
    'Write in a professional, business-like tone. Be concise and direct.',
  friendly:
    'Write in a warm, friendly tone. Be personable and approachable while staying professional.',
  formal:
    'Write in a highly formal tone. Use formal language and structure.',
  short:
    'Keep the email very short (under 100 words). Get straight to the point.',
  long: 'Write a detailed email (200-300 words) covering multiple points of value.',
};

/**
 * Generate a personalized cold email using OpenAI.
 */
export async function generateEmail(
  data: GenerateEmailDto
): Promise<GeneratedEmail> {
  const client = await getOpenAIClient();
  const config = await getOpenAIConfig();
  const tone = data.tone || 'professional';
  const toneInstruction = TONE_INSTRUCTIONS[tone] || TONE_INSTRUCTIONS.professional;

  // Build context about the lead
  const leadContext = buildLeadContext(data);

  const userPrompt = `
Generate a cold outreach email for:
${leadContext}

Tone: ${toneInstruction}

${data.customPrompt ? `Additional instructions: ${data.customPrompt}` : ''}

CRITICAL PERSONALIZATION RULE:
Instead of writing the doctor's name, clinic name, city, or specialization as plain text,
you MUST use the following placeholder tokens. They will be automatically replaced with
the correct value for each recipient at send time:
  - {{doctor_name}}      → Doctor's full name
  - {{clinic_name}}      → Name of the clinic / hospital
  - {{city}}             → City where the clinic is located
  - {{specialization}}   → Doctor's medical specialization

For example, write "Hi {{doctor_name}}," NOT "Hi Dr. Nikhil Goyal,".
Write "I noticed that {{clinic_name}} in {{city}} ..." NOT hardcoded names.
You MUST use these tokens everywhere a personalized value appears.

Return the response in the following JSON format ONLY (no markdown, no extra text):
{
  "subject": "Email subject line",
  "body": "Full HTML email body with proper formatting",
  "plainText": "Plain text version of the email"
}
`;

  const response = await client.chat.completions.create({
    model: config.model,
    temperature: config.temperature,
    max_tokens: config.maxTokens,
    messages: [
      { role: 'system', content: config.systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('Failed to generate email: No response from OpenAI');
  }

  try {
    const parsed = JSON.parse(content) as GeneratedEmail;

    // --- Hardcoded signature (always appended, overrides whatever AI wrote) ---
    const signatureHtml = `<p style="margin-top:16px;line-height:1.6;">
Warm regards,<br>
<strong>Divya Jain</strong> | <a href="tel:8169767685">8169767685</a><br>
<strong>Prakshal Jain</strong> | <a href="tel:9702404834">9702404834</a><br>
<em>The Sociocraft Team</em>
</p>`;
    const signaturePlain = `\nWarm regards,\nDivya Jain | 8169767685\nPrakshal Jain | 9702404834\nThe Sociocraft Team`;

    // Strip any sign-off the AI may have written (Best regards / Warm regards / Sincerely etc.)
    const signOffPattern = /(<p[^>]*>)?\s*(Best regards|Warm regards|Sincerely|Regards|Thanks|Thank you)[^<]*(<br\s*\/?>.*?)?(<\/p>)?(\s*<p[^>]*>.*?<\/p>)?\s*$/is;
    const cleanedBody = (parsed.body || '').replace(signOffPattern, '');
    const cleanedPlain = (parsed.plainText || '').replace(/(Best regards|Warm regards|Sincerely|Regards|Thanks|Thank you)[\s\S]*$/i, '');

    parsed.body = cleanedBody.trimEnd() + '\n' + signatureHtml;
    parsed.plainText = cleanedPlain.trimEnd() + signaturePlain;

    return parsed;
  } catch {
    throw new Error('Failed to parse AI response. Please try again.');
  }
}

/**
 * Build a detailed context string from lead data for the AI prompt.
 */
function buildLeadContext(data: GenerateEmailDto): string {
  const lines: string[] = [];

  if (data.doctorName) lines.push(`Doctor Name: ${data.doctorName}`);
  if (data.clinicName) lines.push(`Clinic/Hospital: ${data.clinicName}`);
  if (data.specialization) lines.push(`Specialization: ${data.specialization}`);
  if (data.city) lines.push(`Location: ${data.city}`);

  if (data.website) {
    lines.push(`Website: ${data.website}`);
    lines.push(`Website Status: Active`);
  } else {
    lines.push(`Website: No website found (great opportunity!)`);
  }

  if (data.googleRating) {
    lines.push(`Google Rating: ${data.googleRating}/5`);
    if (data.reviews) lines.push(`Number of Reviews: ${data.reviews}`);
  } else {
    lines.push(`Google Reviews: Not listed on Google (opportunity to set up)`);
  }

  if (data.additionalContext) {
    lines.push(`\nAdditional Context: ${data.additionalContext}`);
  }

  return lines.join('\n');
}

/**
 * Test the OpenAI connection and API key validity.
 */
export async function testOpenAIConnection(): Promise<{
  success: boolean;
  model?: string;
  error?: string;
}> {
  try {
    const client = await getOpenAIClient();
    const config = await getOpenAIConfig();

    const response = await client.chat.completions.create({
      model: config.model,
      max_tokens: 10,
      messages: [{ role: 'user', content: 'Say "OK"' }],
    });

    return {
      success: true,
      model: response.model,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Score a lead's digital marketing opportunities using AI.
 */
export async function scoreLeadOpportunities(leadData: {
  website?: string;
  googleRating?: number;
  reviews?: number;
  instagram?: string;
  specialization?: string;
}): Promise<{
  websiteScore: number;
  seoScore: number;
  socialScore: number;
  leadScore: number;
  insights: string[];
}> {
  try {
    const client = await getOpenAIClient();
    const config = await getOpenAIConfig();

    const prompt = `
Analyze this healthcare provider's digital marketing presence and score their opportunities (0-100):

${leadData.website ? `Website: ${leadData.website}` : 'Website: None (score high for opportunity)'}
${leadData.googleRating ? `Google Rating: ${leadData.googleRating}/5 with ${leadData.reviews || 0} reviews` : 'Google: Not listed'}
${leadData.instagram ? `Instagram: @${leadData.instagram}` : 'Instagram: None'}
Specialization: ${leadData.specialization || 'Not specified'}

Return JSON ONLY:
{
  "websiteScore": <0-100, higher = more opportunity for improvement>,
  "seoScore": <0-100, higher = more SEO opportunity>,
  "socialScore": <0-100, higher = more social media opportunity>,
  "leadScore": <0-100, overall lead quality>,
  "insights": ["insight1", "insight2", "insight3"]
}
`;

    const response = await client.chat.completions.create({
      model: config.model,
      max_tokens: 300,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error('No response');

    return JSON.parse(content);
  } catch {
    // Return default scores if AI fails
    return {
      websiteScore: leadData.website ? 40 : 90,
      seoScore: (leadData.reviews || 0) < 10 ? 80 : 50,
      socialScore: leadData.instagram ? 40 : 85,
      leadScore: 70,
      insights: ['Digital presence needs improvement', 'Good opportunity for outreach'],
    };
  }
}

export default { generateEmail, testOpenAIConnection, scoreLeadOpportunities };

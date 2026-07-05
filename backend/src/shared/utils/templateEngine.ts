/**
 * Template Engine Utility
 * Replaces {{variable}} placeholders in email templates with actual lead data
 */

/**
 * Available template variables and their descriptions.
 */
export const TEMPLATE_VARIABLES = {
  '{{doctor_name}}': 'Full name of the doctor',
  '{{clinic_name}}': 'Name of the clinic / hospital',
  '{{city}}': 'City where the clinic is located',
  '{{state}}': 'State where the clinic is located',
  '{{specialization}}': 'Doctor\'s specialization',
  '{{email}}': 'Doctor\'s email address',
  '{{phone}}': 'Doctor\'s phone number',
  '{{website}}': 'Clinic website URL',
  '{{google_rating}}': 'Google rating (e.g., 4.5)',
  '{{reviews}}': 'Number of Google reviews',
  '{{instagram}}': 'Instagram handle',
  '{{sender_name}}': 'Name of the sender (from SMTP config)',
  '{{agency}}': 'Agency name (Sociocraft)',
  '{{date}}': 'Current date',
};

export interface TemplateData {
  doctor_name?: string;
  clinic_name?: string;
  city?: string;
  state?: string;
  specialization?: string;
  email?: string;
  phone?: string;
  website?: string;
  google_rating?: number | string;
  reviews?: number | string;
  instagram?: string;
  sender_name?: string;
  agency?: string;
  [key: string]: string | number | undefined;
}

/**
 * Render a template string by replacing {{variable}} placeholders.
 */
export function renderTemplate(template: string, data: TemplateData): string {
  let rendered = template;

  // Replace date placeholder
  const today = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  rendered = rendered.replace(/\{\{date\}\}/g, today);
  rendered = rendered.replace(/\{\{agency\}\}/g, data.agency || 'Sociocraft');

  // Replace all other placeholders
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined && value !== null) {
      const placeholder = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
      rendered = rendered.replace(placeholder, String(value));
    }
  }

  // Remove any remaining unresolved placeholders
  rendered = rendered.replace(/\{\{[^}]+\}\}/g, '');

  return rendered;
}

/**
 * Extract all variable placeholders from a template string.
 */
export function extractVariables(template: string): string[] {
  const matches = template.match(/\{\{([^}]+)\}\}/g) || [];
  return [...new Set(matches)];
}

/**
 * Build template data from a lead object.
 */
export function buildTemplateData(
  lead: Record<string, unknown>,
  senderName?: string
): TemplateData {
  return {
    doctor_name: (lead.doctorName as string) || '',
    clinic_name: (lead.clinicName as string) || '',
    city: (lead.city as string) || '',
    state: (lead.state as string) || '',
    specialization: (lead.specialization as string) || '',
    email: (lead.email as string) || '',
    phone: (lead.phone as string) || '',
    website: (lead.website as string) || '',
    google_rating: lead.googleRating ? String(lead.googleRating) : '',
    reviews: lead.reviews ? String(lead.reviews) : '',
    instagram: (lead.instagram as string) || '',
    sender_name: senderName || process.env.SMTP_FROM_NAME || 'Sociocraft Team',
    agency: 'Sociocraft',
  };
}

export default { renderTemplate, extractVariables, buildTemplateData, TEMPLATE_VARIABLES };

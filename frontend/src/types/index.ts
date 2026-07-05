/**
 * Frontend Type Definitions
 * Mirrors backend types for full-stack type safety
 */

// ─── Enums ────────────────────────────────────────────────────────────────────
export type Role = 'ADMIN' | 'MANAGER' | 'SALES_EXECUTIVE';
export type LeadStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
export type LeadPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type PipelineStage =
  | 'NEW' | 'CONTACTED' | 'EMAIL_SENT' | 'OPENED'
  | 'REPLIED' | 'INTERESTED' | 'MEETING_SCHEDULED'
  | 'PROPOSAL_SENT' | 'WON' | 'LOST';
export type CampaignStatus = 'DRAFT' | 'SCHEDULED' | 'RUNNING' | 'COMPLETED' | 'PAUSED';
export type EmailStatus = 'QUEUED' | 'SENT' | 'DELIVERED' | 'OPENED' | 'CLICKED' | 'REPLIED' | 'BOUNCED' | 'SPAM' | 'FAILED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type ActivityType =
  | 'EMAIL_SENT' | 'EMAIL_OPENED' | 'EMAIL_REPLIED' | 'NOTE_ADDED'
  | 'CALL_LOGGED' | 'MEETING_SCHEDULED' | 'TASK_CREATED' | 'TASK_COMPLETED'
  | 'STATUS_CHANGED' | 'STAGE_CHANGED' | 'FILE_UPLOADED' | 'LEAD_CREATED' | 'LEAD_UPDATED'
  | 'WHATSAPP_GENERATED' | 'WHATSAPP_OPENED' | 'WHATSAPP_COPIED'
  | 'WHATSAPP_SEND_CONFIRMED' | 'WHATSAPP_REPLIED';


// ─── Auth ─────────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar: string | null;
  phone: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  _count?: { assignedLeads: number; tasks: number };
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

// ─── Lead ─────────────────────────────────────────────────────────────────────
export interface Lead {
  id: string;
  doctorName: string;
  clinicName: string | null;
  specialization: string | null;
  email: string;
  phone: string | null;
  whatsapp: string | null;
  city: string | null;
  state: string | null;
  website: string | null;
  googleRating: number | null;
  reviews: number | null;
  instagram: string | null;
  status: LeadStatus;
  priority: LeadPriority;
  pipelineStage: PipelineStage;
  notes: string | null;
  tags: string[] | null;
  websiteScore: number | null;
  seoScore: number | null;
  socialScore: number | null;
  leadScore: number | null;
  assignedToId: string | null;
  assignedTo: Pick<User, 'id' | 'name' | 'avatar'> | null;
  createdAt: string;
  updatedAt: string;
  _count?: { emailLogs: number; tasks: number };
  emailLogs?: EmailLog[];
  tasks?: Task[];
  activities?: Activity[];
}

export interface CreateLeadInput {
  doctorName: string;
  clinicName?: string;
  specialization?: string;
  email: string;
  phone?: string;
  whatsapp?: string;
  city?: string;
  state?: string;
  website?: string;
  googleRating?: number;
  reviews?: number;
  instagram?: string;
  status?: LeadStatus;
  priority?: LeadPriority;
  pipelineStage?: PipelineStage;
  notes?: string;
  tags?: string[];
  assignedToId?: string;
}

// ─── Campaign ─────────────────────────────────────────────────────────────────
export interface Campaign {
  id: string;
  name: string;
  description: string | null;
  status: CampaignStatus;
  scheduledAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  fromName: string | null;
  fromEmail: string | null;
  rateLimit: number;
  followUpDays1: number;
  followUpDays2: number;
  closeDays: number;
  templateId: string | null;
  template: EmailTemplate | null;
  createdById: string | null;
  createdBy: Pick<User, 'id' | 'name'> | null;
  createdAt: string;
  _count?: { leads: number; emailLogs: number };
  stats?: CampaignStats;
}

export interface CampaignStats {
  totalLeads: number;
  sent: number;
  opened: number;
  replied: number;
  bounced: number;
  openRate: number;
  replyRate: number;
}

// ─── Email Template ───────────────────────────────────────────────────────────
export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  preview: string | null;
  variables: Record<string, string> | null;
  isActive: boolean;
  createdAt: string;
}

// ─── Email Log ────────────────────────────────────────────────────────────────
export interface EmailLog {
  id: string;
  subject: string | null;
  status: EmailStatus;
  trackingId: string | null;
  sentAt: string | null;
  openedAt: string | null;
  repliedAt: string | null;
  bouncedAt: string | null;
  isFollowUp: boolean;
  followUpNo: number | null;
  createdAt: string;
  lead?: Pick<Lead, 'id' | 'doctorName' | 'email'>;
  campaign?: Pick<Campaign, 'id' | 'name'> | null;
}

// ─── Task ─────────────────────────────────────────────────────────────────────
export interface Task {
  id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  dueDate: string | null;
  completed: boolean;
  completedAt: string | null;
  leadId: string | null;
  assignedToId: string | null;
  createdAt: string;
  lead?: Pick<Lead, 'id' | 'doctorName' | 'clinicName'> | null;
  assignedTo?: Pick<User, 'id' | 'name' | 'avatar'> | null;
}

// ─── Activity ─────────────────────────────────────────────────────────────────
export interface Activity {
  id: string;
  type: ActivityType;
  description: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  leadId: string;
  userId: string | null;
  lead?: Pick<Lead, 'id' | 'doctorName' | 'clinicName'>;
  user?: Pick<User, 'id' | 'name' | 'avatar'> | null;
}

// ─── SMTP Config ──────────────────────────────────────────────────────────────
export interface SMTPConfig {
  id: string;
  name: string;
  provider: 'CUSTOM' | 'GMAIL' | 'ZOHO' | 'MAILGUN' | 'AMAZON_SES';
  host: string;
  port: number;
  username: string;
  encryption: 'NONE' | 'TLS' | 'SSL' | 'STARTTLS';
  fromName: string;
  fromEmail: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
}

// ─── Analytics ────────────────────────────────────────────────────────────────
export interface DashboardOverview {
  totalLeads: number;
  emailsSent: number;
  repliesReceived: number;
  interestedLeads: number;
  meetingsScheduled: number;
  followUpsDueToday: number;
  openRate: number;
  replyRate: number;
  positiveReplyRate: number;
}

export interface ChartDataPoint {
  label: string;
  value: number;
  date?: string;
  sent?: number;
  replied?: number;
}

// ─── API ──────────────────────────────────────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

// ─── WhatsApp ─────────────────────────────────────────────────────────────
export type WhatsAppStatus = 'GENERATED' | 'OPENED' | 'CONFIRMED' | 'REPLIED';
export type WhatsAppReplyStatus = 'REPLIED' | 'NO_REPLY' | 'INTERESTED' | 'MEETING_BOOKED' | 'NOT_INTERESTED';
export type WhatsAppTone = 'professional' | 'friendly' | 'formal' | 'short';

export interface WhatsAppMessage {
  id: string;
  leadId: string;
  generatedMessage: string;
  editedMessage: string | null;
  status: WhatsAppStatus;
  tone: string | null;
  phoneUsed: string | null;
  waUrl: string | null;
  createdAt: string;
  openedAt: string | null;
  sentConfirmedAt: string | null;
  replyStatus: WhatsAppReplyStatus | null;
  createdById: string | null;
  createdBy?: Pick<User, 'id' | 'name' | 'avatar'> | null;
}

export interface WhatsAppAnalytics {
  totalGenerated: number;
  totalOpened: number;
  totalConfirmed: number;
  totalReplied: number;
  totalInterested: number;
  totalMeetings: number;
  conversionRate: number;
  openRate: number;
  confirmRate: number;
  replyRate: number;
}

export interface GeneratedWhatsApp {
  id: string;
  message: string;
  phoneUsed: string;
  waUrl: string;
  characterCount: number;
  wordCount: number;
}

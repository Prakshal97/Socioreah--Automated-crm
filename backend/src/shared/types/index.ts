/**
 * SocioReach CRM - Backend Types
 * Central type definitions for the entire backend application
 */

import { Request } from 'express';
import {
  Role,
  LeadStatus,
  LeadPriority,
  PipelineStage,
  CampaignStatus,
  EmailStatus,
  TaskPriority,
  ActivityType,
  FollowUpStatus,
  SMTPEncryption,
  SMTPProvider,
  NotificationType,
} from '@prisma/client';

// ─── Re-export Prisma Enums ────────────────────────────────────────────────────
export {
  Role,
  LeadStatus,
  LeadPriority,
  PipelineStage,
  CampaignStatus,
  EmailStatus,
  TaskPriority,
  ActivityType,
  FollowUpStatus,
  SMTPEncryption,
  SMTPProvider,
  NotificationType,
};

// ─── Auth Types ────────────────────────────────────────────────────────────────
export interface JwtPayload {
  userId: string;
  email: string;
  role: Role;
  name: string;
}

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

// ─── API Response Types ────────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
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

export interface PaginatedQuery {
  page?: string;
  limit?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// ─── Lead Types ────────────────────────────────────────────────────────────────
export interface CreateLeadDto {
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

export interface UpdateLeadDto extends Partial<CreateLeadDto> {
  websiteScore?: number;
  seoScore?: number;
  socialScore?: number;
  leadScore?: number;
}

export interface LeadFilters {
  status?: LeadStatus;
  priority?: LeadPriority;
  pipelineStage?: PipelineStage;
  assignedToId?: string;
  city?: string;
  state?: string;
  specialization?: string;
  search?: string;
  tags?: string[];
  dateFrom?: string;
  dateTo?: string;
}

// ─── Campaign Types ────────────────────────────────────────────────────────────
export interface CreateCampaignDto {
  name: string;
  description?: string;
  templateId?: string;
  leadIds?: string[];
  scheduledAt?: Date;
  fromName?: string;
  fromEmail?: string;
  replyTo?: string;
  rateLimit?: number;
  followUpDays1?: number;
  followUpDays2?: number;
  closeDays?: number;
}

export interface SendCampaignDto {
  campaignId: string;
  smtpConfigId?: string;
  sendImmediately?: boolean;
}

// ─── Email Types ───────────────────────────────────────────────────────────────
export interface SendEmailDto {
  to: string;
  toName?: string;
  subject: string;
  html: string;
  text?: string;
  attachments?: EmailAttachment[];
  smtpConfigId?: string;
  leadId?: string;
  campaignId?: string;
}

export interface EmailAttachment {
  filename: string;
  content: Buffer | string;
  contentType?: string;
}

export interface SMTPConfigDto {
  name: string;
  provider: SMTPProvider;
  host: string;
  port: number;
  username: string;
  password: string;
  encryption: SMTPEncryption;
  fromName: string;
  fromEmail: string;
  isDefault?: boolean;
}

// ─── AI Types ─────────────────────────────────────────────────────────────────
export interface GenerateEmailDto {
  doctorName: string;
  clinicName?: string;
  city?: string;
  specialization?: string;
  website?: string;
  googleRating?: number;
  reviews?: number;
  tone?: 'professional' | 'friendly' | 'formal' | 'short' | 'long';
  additionalContext?: string;
  customPrompt?: string;
}

export interface GeneratedEmail {
  subject: string;
  body: string;
  plainText?: string;
}

export interface OpenAIConfigDto {
  apiKey?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
}

// ─── Task Types ────────────────────────────────────────────────────────────────
export interface CreateTaskDto {
  title: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: Date;
  leadId?: string;
  assignedToId?: string;
}

// ─── Analytics Types ───────────────────────────────────────────────────────────
export interface AnalyticsOverview {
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

export interface ChartData {
  label: string;
  value: number;
  date?: string;
}

// ─── Import Types ──────────────────────────────────────────────────────────────
export interface ImportResult {
  total: number;
  imported: number;
  duplicates: number;
  errors: ImportError[];
}

export interface ImportError {
  row: number;
  field: string;
  message: string;
  data?: unknown;
}

// ─── Notification Types ────────────────────────────────────────────────────────
export interface CreateNotificationDto {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
}

// ─── WhatsApp Types ───────────────────────────────────────────────────────────
export type WhatsAppTone = 'professional' | 'friendly' | 'formal' | 'short';

export interface GenerateWhatsAppDto {
  leadId: string;
  tone?: WhatsAppTone;
  customInstructions?: string;
  enableEmoji?: boolean;
}

export interface BulkGenerateWhatsAppDto {
  leadIds: string[];
  tone?: WhatsAppTone;
  customInstructions?: string;
  enableEmoji?: boolean;
}

export interface GeneratedWhatsApp {
  id: string;
  message: string;
  phoneUsed: string;
  waUrl: string;
  characterCount: number;
  wordCount: number;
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

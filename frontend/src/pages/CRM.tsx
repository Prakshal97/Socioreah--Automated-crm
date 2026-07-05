/**
 * CRM — Lead Profile Page
 * Full lead detail view with tabbed sections: Overview, Email History,
 * WhatsApp, Activity Timeline, and Tasks.
 */

import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Star, Mail, Phone, Globe, MapPin,
  MessageSquare, Activity, CheckSquare, Loader2,
  Clock, ExternalLink, Tag, User2, TrendingUp, AlertCircle
} from 'lucide-react';
import { leadsApi } from '../services/api';
import type { Lead, Activity as ActivityType, EmailLog } from '../types';
import { formatDistanceToNow, format } from 'date-fns';
import WhatsAppMessageCard from '../components/whatsapp/WhatsAppMessageCard';
import WhatsAppHistoryTimeline from '../components/whatsapp/WhatsAppHistoryTimeline';

type Tab = 'overview' | 'email' | 'whatsapp' | 'activity' | 'tasks';

const STAGE_COLORS: Record<string, string> = {
  NEW: 'bg-gray-100 text-gray-700', CONTACTED: 'bg-blue-100 text-blue-700',
  EMAIL_SENT: 'bg-purple-100 text-purple-700', OPENED: 'bg-yellow-100 text-yellow-700',
  REPLIED: 'bg-green-100 text-green-700', INTERESTED: 'bg-pink-100 text-pink-700',
  MEETING_SCHEDULED: 'bg-green-100 text-green-700', PROPOSAL_SENT: 'bg-blue-100 text-blue-700',
  WON: 'bg-emerald-100 text-emerald-700', LOST: 'bg-red-100 text-red-700',
};

const EMAIL_STATUS_COLORS: Record<string, string> = {
  SENT: 'bg-blue-100 text-blue-700', DELIVERED: 'bg-green-100 text-green-700',
  OPENED: 'bg-yellow-100 text-yellow-700', REPLIED: 'bg-purple-100 text-purple-700',
  BOUNCED: 'bg-red-100 text-red-700', FAILED: 'bg-red-100 text-red-700',
  QUEUED: 'bg-gray-100 text-gray-600',
};

const ACTIVITY_ICONS: Record<string, string> = {
  EMAIL_SENT: '📧', EMAIL_OPENED: '👁️', EMAIL_REPLIED: '💬',
  NOTE_ADDED: '📝', CALL_LOGGED: '📞', MEETING_SCHEDULED: '📅',
  TASK_CREATED: '✅', TASK_COMPLETED: '✔️', STATUS_CHANGED: '🔄',
  STAGE_CHANGED: '➡️', LEAD_CREATED: '🆕', LEAD_UPDATED: '✏️',
  WHATSAPP_GENERATED: '🤖', WHATSAPP_OPENED: '↗️',
  WHATSAPP_COPIED: '📋', WHATSAPP_SEND_CONFIRMED: '✅', WHATSAPP_REPLIED: '💬',
};

export default function CRM() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [noteText, setNoteText] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['lead', id],
    queryFn: () => leadsApi.getById(id!),
    enabled: !!id,
  });

  const addNoteMutation = useMutation({
    mutationFn: (note: string) => leadsApi.addNote(id!, note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead', id] });
      setNoteText('');
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-400">
        <Loader2 size={24} className="animate-spin mr-3" />
        <span>Loading lead profile...</span>
      </div>
    );
  }

  if (error || !data?.data?.data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertCircle size={32} className="text-red-400 mb-3" />
        <p className="text-sm font-medium text-gray-700">Lead not found</p>
        <button onClick={() => navigate('/leads')} className="btn btn-secondary mt-4 text-sm gap-1.5">
          <ArrowLeft size={14} /> Back to Leads
        </button>
      </div>
    );
  }

  const lead: Lead & {
    activities?: ActivityType[];
    emailLogs?: EmailLog[];
    tasks?: { id: string; title: string; completed: boolean; dueDate: string | null; priority: string }[];
  } = data.data.data;

  const phone = lead.whatsapp || lead.phone;

  const TABS: { key: Tab; label: string; icon: React.ReactNode; count?: number }[] = [
    { key: 'overview', label: 'Overview', icon: <User2 size={13} /> },
    { key: 'email', label: 'Email', icon: <Mail size={13} />, count: lead.emailLogs?.length },
    { key: 'whatsapp', label: 'WhatsApp', icon: <MessageSquare size={13} /> },
    { key: 'activity', label: 'Activity', icon: <Activity size={13} />, count: lead.activities?.length },
    { key: 'tasks', label: 'Tasks', icon: <CheckSquare size={13} />, count: lead.tasks?.length },
  ];

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Back */}
      <button
        id="crm-back-btn"
        onClick={() => navigate('/leads')}
        className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 transition-colors"
      >
        <ArrowLeft size={14} />
        All Leads
      </button>

      {/* Lead Hero Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-5"
      >
        <div className="flex items-start gap-4">
          {/* Avatar */}
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#F3C5CB] to-[#1A1A2E] flex items-center justify-center text-white text-xl font-bold flex-shrink-0 shadow-md">
            {lead.doctorName.charAt(0)}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h1 className="text-lg font-bold text-gray-900">{lead.doctorName}</h1>
                {lead.clinicName && (
                  <p className="text-sm text-gray-500">{lead.clinicName}</p>
                )}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-xs font-medium px-2 py-1 rounded-lg ${STAGE_COLORS[lead.pipelineStage] || 'bg-gray-100 text-gray-600'}`}>
                  {lead.pipelineStage.replace(/_/g, ' ')}
                </span>
                {lead.leadScore !== null && (
                  <span className="flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg bg-amber-50 text-amber-700">
                    <TrendingUp size={11} />
                    Score: {lead.leadScore}
                  </span>
                )}
              </div>
            </div>

            {/* Meta row */}
            <div className="flex flex-wrap gap-3 mt-2">
              {lead.specialization && (
                <span className="text-xs text-gray-500 flex items-center gap-1">
                  <Tag size={11} /> {lead.specialization}
                </span>
              )}
              {lead.city && (
                <span className="text-xs text-gray-500 flex items-center gap-1">
                  <MapPin size={11} /> {lead.city}{lead.state ? `, ${lead.state}` : ''}
                </span>
              )}
              {lead.googleRating && (
                <span className="text-xs text-gray-500 flex items-center gap-1">
                  <Star size={11} className="text-yellow-400 fill-current" />
                  {lead.googleRating} ({lead.reviews || 0} reviews)
                </span>
              )}
              {lead.email && (
                <a href={`mailto:${lead.email}`} className="text-xs text-blue-500 hover:underline flex items-center gap-1">
                  <Mail size={11} /> {lead.email}
                </a>
              )}
              {phone && (
                <a href={`tel:${phone}`} className="text-xs text-gray-500 flex items-center gap-1">
                  <Phone size={11} /> {phone}
                </a>
              )}
              {lead.website && (
                <a href={lead.website} target="_blank" rel="noreferrer" className="text-xs text-blue-500 hover:underline flex items-center gap-1">
                  <Globe size={11} /> Website
                </a>
              )}
              {lead.instagram && (
                <span className="text-xs text-pink-500 flex items-center gap-1">
                  <Globe size={11} /> @{lead.instagram}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Score bars */}
        {(lead.websiteScore || lead.seoScore || lead.socialScore) && (
          <div className="mt-4 pt-4 border-t border-gray-50 grid grid-cols-3 gap-4">
            {[
              { label: 'Website', value: lead.websiteScore, color: '#3B82F6' },
              { label: 'SEO', value: lead.seoScore, color: '#8B5CF6' },
              { label: 'Social', value: lead.socialScore, color: '#EC4899' },
            ].map(({ label, value, color }) =>
              value !== null && value !== undefined ? (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>{label}</span>
                    <span className="font-medium text-gray-700">{value}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${value}%` }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: color }}
                    />
                  </div>
                </div>
              ) : null
            )}
          </div>
        )}
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-100 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            id={`crm-tab-${tab.key}`}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === tab.key
                ? 'border-gray-900 text-gray-900'
                : 'border-transparent text-gray-400 hover:text-gray-600'
            }`}
          >
            {tab.icon}
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span className={`text-[10px] rounded-full px-1.5 py-0.5 font-semibold ${
                activeTab === tab.key ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-500'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.15 }}
        >
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Details */}
              <div className="card p-4 space-y-3">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Lead Details</h3>
                {[
                  { label: 'Priority', value: lead.priority },
                  { label: 'Status', value: lead.status },
                  { label: 'Assigned To', value: lead.assignedTo?.name || 'Unassigned' },
                  { label: 'Created', value: format(new Date(lead.createdAt), 'dd MMM yyyy') },
                  { label: 'Last Updated', value: formatDistanceToNow(new Date(lead.updatedAt), { addSuffix: true }) },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">{label}</span>
                    <span className="font-medium text-gray-700">{value}</span>
                  </div>
                ))}
                {lead.tags && Array.isArray(lead.tags) && lead.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {(lead.tags as string[]).map((tag) => (
                      <span key={tag} className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">{tag}</span>
                    ))}
                  </div>
                )}
              </div>

              {/* Notes */}
              <div className="card p-4 space-y-3">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Notes</h3>
                {lead.notes && (
                  <p className="text-sm text-gray-600 leading-relaxed bg-gray-50 rounded-lg p-3 border border-gray-100">
                    {lead.notes}
                  </p>
                )}
                <div className="space-y-2">
                  <textarea
                    id="crm-note-input"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add a note..."
                    rows={3}
                    className="input text-sm resize-none"
                  />
                  <button
                    id="crm-add-note-btn"
                    onClick={() => addNoteMutation.mutate(noteText)}
                    disabled={!noteText.trim() || addNoteMutation.isPending}
                    className="btn btn-primary text-sm w-full gap-1.5 disabled:opacity-50"
                  >
                    {addNoteMutation.isPending ? <Loader2 size={13} className="animate-spin" /> : null}
                    Save Note
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Email Tab */}
          {activeTab === 'email' && (
            <div className="space-y-3">
              {!lead.emailLogs || lead.emailLogs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Mail size={28} className="text-gray-300 mb-3" />
                  <p className="text-sm text-gray-500">No emails sent to this lead yet</p>
                </div>
              ) : (
                lead.emailLogs.map((log) => (
                  <div key={log.id} className="card p-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-gray-800">{log.subject || 'No subject'}</p>
                        {log.campaign && (
                          <p className="text-xs text-gray-400">Campaign: {log.campaign.name}</p>
                        )}
                      </div>
                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-md ${EMAIL_STATUS_COLORS[log.status] || 'bg-gray-100 text-gray-500'}`}>
                        {log.status}
                      </span>
                    </div>
                    <div className="flex gap-3 text-xs text-gray-400">
                      {log.sentAt && <span className="flex items-center gap-1"><Clock size={10} />Sent {formatDistanceToNow(new Date(log.sentAt), { addSuffix: true })}</span>}
                      {log.openedAt && <span className="flex items-center gap-1"><ExternalLink size={10} />Opened</span>}
                      {log.repliedAt && <span className="flex items-center gap-1 text-green-600">Replied</span>}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* WhatsApp Tab */}
          {activeTab === 'whatsapp' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="card p-4">
                <WhatsAppMessageCard lead={lead} />
              </div>
              <div className="card p-4">
                <WhatsAppHistoryTimeline leadId={lead.id} />
              </div>
            </div>
          )}

          {/* Activity Tab */}
          {activeTab === 'activity' && (
            <div className="space-y-2">
              {!lead.activities || lead.activities.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Activity size={28} className="text-gray-300 mb-3" />
                  <p className="text-sm text-gray-500">No activity logged yet</p>
                </div>
              ) : (
                <div className="relative pl-5">
                  {/* Timeline line */}
                  <div className="absolute left-2 top-0 bottom-0 w-px bg-gray-100" />
                  {lead.activities.map((activity, i) => (
                    <motion.div
                      key={activity.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="relative mb-3 last:mb-0"
                    >
                      {/* Dot */}
                      <div className="absolute -left-3 top-1.5 w-3 h-3 rounded-full bg-white border-2 border-gray-200 flex items-center justify-center text-[8px]">
                        {ACTIVITY_ICONS[activity.type] || '•'}
                      </div>
                      <div className="card p-3 ml-1 hover:shadow-sm transition-shadow">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm text-gray-700 leading-snug">{activity.description}</p>
                          <span className="text-[10px] text-gray-400 flex-shrink-0 flex items-center gap-1">
                            <Clock size={9} />
                            {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                        {activity.user && (
                          <p className="text-[11px] text-gray-400 mt-1">by {activity.user.name}</p>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tasks Tab */}
          {activeTab === 'tasks' && (
            <div className="space-y-2">
              {!lead.tasks || lead.tasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <CheckSquare size={28} className="text-gray-300 mb-3" />
                  <p className="text-sm text-gray-500">No tasks for this lead</p>
                </div>
              ) : (
                lead.tasks.map((task) => (
                  <div key={task.id} className={`card p-3 flex items-center gap-3 ${task.completed ? 'opacity-60' : ''}`}>
                    <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${task.completed ? 'border-green-400 bg-green-400' : 'border-gray-300'}`} />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm ${task.completed ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                        {task.title}
                      </p>
                      {task.dueDate && (
                        <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                          <Clock size={9} />
                          Due {format(new Date(task.dueDate), 'dd MMM yyyy')}
                        </p>
                      )}
                    </div>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                      task.priority === 'HIGH' || task.priority === 'URGENT'
                        ? 'bg-red-50 text-red-600'
                        : 'bg-gray-100 text-gray-500'
                    }`}>
                      {task.priority}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

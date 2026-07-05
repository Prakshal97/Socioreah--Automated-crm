/**
 * Campaigns Page
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Play, Pause, Trash2, Eye, Loader2, X, Send, Calendar, Users, Mail, CheckSquare, Square, AlertCircle } from 'lucide-react';
import { campaignsApi, templatesApi, leadsApi } from '../services/api';
import { Campaign, CampaignStatus, Lead } from '../types';
import { formatDistanceToNow, format } from 'date-fns';

const STATUS_BADGES: Record<CampaignStatus, string> = {
  DRAFT: 'badge-gray', SCHEDULED: 'badge-blue', RUNNING: 'badge-yellow',
  COMPLETED: 'badge-green', PAUSED: 'badge-red',
};

const STATUS_ICONS: Record<CampaignStatus, string> = {
  DRAFT: '📝', SCHEDULED: '⏰', RUNNING: '🔄', COMPLETED: '✅', PAUSED: '⏸️',
};

export default function Campaigns() {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [managingCampaign, setManagingCampaign] = useState<Campaign | null>(null);
  const [selectedLeadIds, setSelectedLeadIds] = useState<Set<string>>(new Set());
  const [leadSearch, setLeadSearch] = useState('');
  const [form, setForm] = useState({
    name: '', description: '', templateId: '', fromName: 'Sociocraft',
    fromEmail: '', rateLimit: '50', followUpDays1: '3', followUpDays2: '7', closeDays: '14',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['campaigns'],
    queryFn: () => campaignsApi.getAll(),
  });

  const { data: templatesData } = useQuery({
    queryKey: ['templates'],
    queryFn: () => templatesApi.getAll(),
  });

  const { data: leadsData } = useQuery({
    queryKey: ['leads-all'],
    queryFn: () => leadsApi.getAll({ limit: 200 }),
    enabled: !!managingCampaign,
  });

  const campaigns: Campaign[] = data?.data?.data || [];
  const templates = templatesData?.data?.data || [];
  const allLeads: Lead[] = leadsData?.data?.data || [];

  const filteredLeads = allLeads.filter((l) =>
    !leadSearch ||
    l.doctorName?.toLowerCase().includes(leadSearch.toLowerCase()) ||
    l.clinicName?.toLowerCase().includes(leadSearch.toLowerCase()) ||
    l.city?.toLowerCase().includes(leadSearch.toLowerCase())
  );

  const createMutation = useMutation({
    mutationFn: (d: typeof form) => campaignsApi.create({
      ...d, rateLimit: parseInt(d.rateLimit),
      followUpDays1: parseInt(d.followUpDays1),
      followUpDays2: parseInt(d.followUpDays2),
      closeDays: parseInt(d.closeDays),
    }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['campaigns'] }); setShowCreate(false); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => campaignsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['campaigns'] }),
  });

  const sendMutation = useMutation({
    mutationFn: (id: string) => campaignsApi.send(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      setManagingCampaign(null);
    },
  });

  const pauseMutation = useMutation({
    mutationFn: (id: string) => campaignsApi.pause(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['campaigns'] }),
  });

  const addLeadsMutation = useMutation({
    mutationFn: ({ id, leadIds }: { id: string; leadIds: string[] }) =>
      campaignsApi.addLeads(id, leadIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      const count = selectedLeadIds.size;
      setSelectedLeadIds(new Set());
      alert(`✅ ${count} lead(s) added to campaign! Now click Launch Campaign.`);
    },
  });

  const openManage = (campaign: Campaign) => {
    setManagingCampaign(campaign);
    setSelectedLeadIds(new Set());
    setLeadSearch('');
  };

  const toggleLead = (id: string) => {
    const next = new Set(selectedLeadIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedLeadIds(next);
  };

  const toggleAll = () => {
    if (selectedLeadIds.size === filteredLeads.length) {
      setSelectedLeadIds(new Set());
    } else {
      setSelectedLeadIds(new Set(filteredLeads.map((l) => l.id)));
    }
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Campaigns</h1>
          <p className="page-subtitle">{campaigns.length} email campaigns</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary btn-sm">
          <Plus size={14} /> New Campaign
        </button>
      </div>

      {/* Campaign Cards */}
      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 size={24} className="animate-spin text-gray-300" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {campaigns.length === 0 && (
            <div className="col-span-full card p-12 text-center">
              <Send size={32} className="text-gray-200 mx-auto mb-3" />
              <p className="text-sm text-gray-500">No campaigns yet</p>
              <button onClick={() => setShowCreate(true)} className="btn-primary mt-4 btn-sm">
                <Plus size={14} /> Create Your First Campaign
              </button>
            </div>
          )}
          {campaigns.map((campaign, i) => (
            <motion.div
              key={campaign.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="card p-5 space-y-4 hover:shadow-elevated transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span>{STATUS_ICONS[campaign.status]}</span>
                    <span className={`badge ${STATUS_BADGES[campaign.status]}`}>{campaign.status}</span>
                  </div>
                  <h3 className="text-base font-semibold text-gray-900 mt-2 truncate">{campaign.name}</h3>
                  {campaign.description && (
                    <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{campaign.description}</p>
                  )}
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-2">
                <div className="text-center p-2 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-center gap-1">
                    <Users size={12} className="text-gray-400" />
                    <span className="text-sm font-bold text-gray-800">{campaign._count?.leads || 0}</span>
                  </div>
                  <p className="text-[10px] text-gray-400">Leads</p>
                </div>
                <div className="text-center p-2 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-center gap-1">
                    <Mail size={12} className="text-gray-400" />
                    <span className="text-sm font-bold text-gray-800">{campaign._count?.emailLogs || 0}</span>
                  </div>
                  <p className="text-[10px] text-gray-400">Sent</p>
                </div>
                <div className="text-center p-2 bg-gray-50 rounded-lg">
                  <span className="text-sm font-bold text-gray-800">{campaign.rateLimit}/hr</span>
                  <p className="text-[10px] text-gray-400">Rate</p>
                </div>
              </div>

              {campaign.template && (
                <p className="text-xs text-gray-500">
                  Template: <span className="font-medium">{campaign.template.name}</span>
                </p>
              )}

              {campaign.scheduledAt && (
                <p className="text-xs text-gray-400 flex items-center gap-1">
                  <Calendar size={11} />
                  Scheduled: {format(new Date(campaign.scheduledAt), 'MMM d, yyyy HH:mm')}
                </p>
              )}

              {/* Actions */}
              <div className="flex gap-2 pt-1 border-t border-gray-50">
                {campaign.status === 'DRAFT' && (
                  <button
                    onClick={() => {
                      if ((campaign._count?.leads || 0) === 0) {
                        alert('⚠️ No leads yet! Click the 👁 button to add leads first.');
                        return;
                      }
                      sendMutation.mutate(campaign.id);
                    }}
                    className="btn-primary flex-1 btn-sm"
                  >
                    <Play size={12} /> Launch
                  </button>
                )}
                {campaign.status === 'RUNNING' && (
                  <button onClick={() => pauseMutation.mutate(campaign.id)} className="btn-outline flex-1 btn-sm">
                    <Pause size={12} /> Pause
                  </button>
                )}
                {campaign.status === 'PAUSED' && (
                  <button onClick={() => sendMutation.mutate(campaign.id)} className="btn-primary flex-1 btn-sm">
                    <Play size={12} /> Resume
                  </button>
                )}
                <button
                  onClick={() => openManage(campaign)}
                  className="btn-outline btn-sm btn-icon"
                  title="Add Leads & Manage"
                >
                  <Eye size={13} />
                </button>
                <button
                  onClick={() => { if (confirm('Delete campaign?')) deleteMutation.mutate(campaign.id); }}
                  className="btn-icon text-gray-400 hover:text-red-500"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              <p className="text-xs text-gray-300">
                Created {formatDistanceToNow(new Date(campaign.createdAt), { addSuffix: true })}
              </p>
            </motion.div>
          ))}
        </div>
      )}

      {/* ── Manage Campaign Modal (Add Leads + Launch) ── */}
      <AnimatePresence>
        {managingCampaign && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setManagingCampaign(null)} />
            <motion.div initial={{ opacity: 0, scale: 0.96, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 20 }}
              className="relative bg-white rounded-2xl shadow-modal w-full max-w-2xl max-h-[90vh] flex flex-col">

              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-100 shrink-0">
                <div>
                  <h2 className="text-lg font-semibold">{managingCampaign.name}</h2>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {managingCampaign._count?.leads || 0} leads already in campaign
                  </p>
                </div>
                <button onClick={() => setManagingCampaign(null)} className="btn-icon text-gray-400"><X size={18} /></button>
              </div>

              {/* Warning if 0 leads */}
              {(managingCampaign._count?.leads || 0) === 0 && (
                <div className="mx-6 mt-4 flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 text-xs shrink-0">
                  <AlertCircle size={14} className="mt-0.5 shrink-0" />
                  <span>No leads added yet. Select leads below → click <strong>Add Selected Leads</strong> → then click <strong>Launch Campaign</strong>.</span>
                </div>
              )}

              {/* Search */}
              <div className="px-6 pt-4 shrink-0">
                <input
                  type="text"
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  placeholder="Search by doctor name, clinic, city..."
                  className="input w-full py-2 text-sm"
                />
              </div>

              {/* Select All bar */}
              <div className="px-6 pt-3 flex items-center justify-between shrink-0">
                <button onClick={toggleAll} className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-800">
                  {selectedLeadIds.size === filteredLeads.length && filteredLeads.length > 0
                    ? <CheckSquare size={14} className="text-primary-600" />
                    : <Square size={14} />
                  }
                  Select all ({filteredLeads.length})
                </button>
                {selectedLeadIds.size > 0 && (
                  <span className="text-xs font-medium text-primary-600">{selectedLeadIds.size} selected</span>
                )}
              </div>

              {/* Leads list */}
              <div className="overflow-y-auto flex-1 px-6 pb-2 mt-2 space-y-1">
                {filteredLeads.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-8">
                    {leadsData ? 'No leads found' : 'Loading leads...'}
                  </p>
                ) : filteredLeads.map((lead) => (
                  <button
                    key={lead.id}
                    onClick={() => toggleLead(lead.id)}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg border text-left transition-all ${
                      selectedLeadIds.has(lead.id)
                        ? 'bg-primary-50 border-primary-200'
                        : 'bg-gray-50 border-transparent hover:bg-gray-100'
                    }`}
                  >
                    {selectedLeadIds.has(lead.id)
                      ? <CheckSquare size={15} className="text-primary-600 shrink-0" />
                      : <Square size={15} className="text-gray-300 shrink-0" />
                    }
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{lead.doctorName}</p>
                      <p className="text-xs text-gray-400 truncate">{lead.clinicName} · {lead.city} · {lead.email}</p>
                    </div>
                    <span className="text-[10px] text-gray-400 shrink-0">{lead.specialization}</span>
                  </button>
                ))}
              </div>

              {/* Footer */}
              <div className="p-6 border-t border-gray-100 flex gap-3 shrink-0">
                <button
                  disabled={selectedLeadIds.size === 0 || addLeadsMutation.isPending}
                  onClick={() => addLeadsMutation.mutate({ id: managingCampaign.id, leadIds: Array.from(selectedLeadIds) })}
                  className="btn-outline flex-1 disabled:opacity-40"
                >
                  {addLeadsMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Users size={14} />}
                  Add {selectedLeadIds.size > 0 ? `${selectedLeadIds.size} ` : ''}Selected Leads
                </button>
                {managingCampaign.status === 'DRAFT' && (
                  <button
                    disabled={(managingCampaign._count?.leads || 0) === 0 || sendMutation.isPending}
                    onClick={() => sendMutation.mutate(managingCampaign.id)}
                    className="btn-primary flex-1 disabled:opacity-40"
                    title={(managingCampaign._count?.leads || 0) === 0 ? 'Add leads first' : 'Launch campaign'}
                  >
                    {sendMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                    Launch Campaign
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Modal */}
      <AnimatePresence>
        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setShowCreate(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.96, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 20 }}
              className="relative bg-white rounded-2xl shadow-modal w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-6 border-b border-gray-100">
                <h2 className="text-lg font-semibold">New Campaign</h2>
                <button onClick={() => setShowCreate(false)} className="btn-icon text-gray-400"><X size={18} /></button>
              </div>
              <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(form); }} className="p-6 space-y-4">
                <div className="form-group">
                  <label className="label">Campaign Name *</label>
                  <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" required placeholder="e.g., Mumbai Dermatologist Outreach" />
                </div>
                <div className="form-group">
                  <label className="label">Description</label>
                  <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input resize-none" rows={2} />
                </div>
                <div className="form-group">
                  <label className="label">Email Template</label>
                  <select value={form.templateId} onChange={(e) => setForm((p) => ({ ...p, templateId: e.target.value }))} className="input">
                    <option value="">No template — AI will generate per lead ✨</option>
                    {templates.map((t: { id: string; name: string }) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                  {!form.templateId && (
                    <p className="text-xs text-blue-600 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 mt-2">
                      🤖 <strong>AI Mode:</strong> A unique, personalized email will be automatically generated for each lead using their name, clinic, city, and specialization.
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="form-group">
                    <label className="label">From Name</label>
                    <input value={form.fromName} onChange={(e) => setForm((p) => ({ ...p, fromName: e.target.value }))} className="input" />
                  </div>
                  <div className="form-group">
                    <label className="label">From Email</label>
                    <input type="email" value={form.fromEmail} onChange={(e) => setForm((p) => ({ ...p, fromEmail: e.target.value }))} className="input" placeholder="hello@sociocraft.in" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="form-group">
                    <label className="label">Rate Limit (emails/hr)</label>
                    <input type="number" value={form.rateLimit} onChange={(e) => setForm((p) => ({ ...p, rateLimit: e.target.value }))} className="input" />
                  </div>
                  <div className="form-group">
                    <label className="label">Follow-up 1 (days)</label>
                    <input type="number" value={form.followUpDays1} onChange={(e) => setForm((p) => ({ ...p, followUpDays1: e.target.value }))} className="input" />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowCreate(false)} className="btn-outline flex-1">Cancel</button>
                  <button type="submit" disabled={createMutation.isPending} className="btn-primary flex-1">
                    {createMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                    Create Campaign
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

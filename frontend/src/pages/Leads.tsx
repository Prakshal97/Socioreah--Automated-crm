/**
 * Leads Page
 * Full leads management with table, filters, search, import, and bulk actions
 */

import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Upload, Search, Filter, Trash2, UserPlus, Download,
  ChevronLeft, ChevronRight, Star, MoreHorizontal, Eye, Edit2,
  CheckSquare, Square, SlidersHorizontal, X, Loader2, RefreshCw
} from 'lucide-react';
import { leadsApi, usersApi, reportsApi } from '../services/api';
import { Lead, LeadPriority, PipelineStage, User } from '../types';
import LeadForm from '../components/leads/LeadForm';
import LeadImport from '../components/leads/LeadImport';
import WhatsAppMessageCard from '../components/whatsapp/WhatsAppMessageCard';
import WhatsAppBulkOutreach from '../components/whatsapp/WhatsAppBulkOutreach';
import { formatDistanceToNow } from 'date-fns';

const STAGE_COLORS: Record<string, string> = {
  NEW: 'badge-gray', CONTACTED: 'badge-blue', EMAIL_SENT: 'badge-purple',
  OPENED: 'badge-yellow', REPLIED: 'badge-green', INTERESTED: 'badge-pink',
  MEETING_SCHEDULED: 'badge-green', PROPOSAL_SENT: 'badge-blue',
  WON: 'badge-green', LOST: 'badge-red',
};

const PRIORITY_COLORS: Record<string, string> = {
  LOW: 'badge-gray', MEDIUM: 'badge-blue', HIGH: 'badge-yellow', URGENT: 'badge-red',
};

export default function Leads() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [showFilters, setShowFilters] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [waLead, setWaLead] = useState<Lead | null>(null); // single-lead WhatsApp drawer
  const [showBulkWA, setShowBulkWA] = useState(false); // bulk WhatsApp panel

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['leads', page, search, filters],
    queryFn: () => leadsApi.getAll({ page, limit: 25, search: search || undefined, ...filters }),
  });

  const { data: usersData } = useQuery({
    queryKey: ['users'],
    queryFn: () => usersApi.getAll(),
  });

  const deleteMutation = useMutation({
    mutationFn: (ids: string[]) =>
      ids.length === 1 ? leadsApi.delete(ids[0]) : leadsApi.bulkDelete(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      setSelectedIds(new Set());
    },
  });

  const assignMutation = useMutation({
    mutationFn: ({ ids, assignedToId }: { ids: string[]; assignedToId: string }) =>
      leadsApi.bulkAssign(ids, assignedToId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      setSelectedIds(new Set());
    },
  });

  const leads: Lead[] = data?.data?.data || [];
  const meta = data?.data?.meta;
  const users: User[] = usersData?.data?.data || [];

  const handleSelectAll = () => {
    if (selectedIds.size === leads.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(leads.map((l) => l.id)));
    }
  };

  const handleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedIds(next);
  };

  const handleExport = async () => {
    const res = await reportsApi.exportLeads({ format: 'xlsx' });
    const url = URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `leads-${Date.now()}.xlsx`;
    a.click();
  };

  const getPriorityIcon = (priority: LeadPriority) => {
    const colors: Record<string, string> = { LOW: 'text-gray-300', MEDIUM: 'text-blue-400', HIGH: 'text-yellow-400', URGENT: 'text-red-500' };
    return <Star size={13} className={`fill-current ${colors[priority]}`} />;
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Leads</h1>
          <p className="page-subtitle">{meta?.total || 0} total leads in your CRM</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => refetch()} className="btn-ghost btn-sm">
            <RefreshCw size={14} />
          </button>
          <button onClick={handleExport} className="btn-outline btn-sm">
            <Download size={14} />
            Export
          </button>
          <button onClick={() => setShowImport(true)} className="btn-outline btn-sm">
            <Upload size={14} />
            Import
          </button>
          <button onClick={() => setShowCreateForm(true)} className="btn-primary btn-sm">
            <Plus size={14} />
            Add Lead
          </button>
        </div>
      </div>

      {/* Search + Filter Bar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by name, email, city..."
            className="input pl-9 py-2"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X size={13} />
            </button>
          )}
        </div>

        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`btn-outline btn-sm ${Object.keys(filters).length > 0 ? 'border-primary-300 text-primary-700 bg-primary-50' : ''}`}
        >
          <SlidersHorizontal size={14} />
          Filters
          {Object.keys(filters).length > 0 && (
            <span className="w-4 h-4 rounded-full bg-primary-400 text-white text-[10px] flex items-center justify-center">
              {Object.keys(filters).length}
            </span>
          )}
        </button>

        {/* Bulk Actions */}
        {selectedIds.size > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2 ml-auto"
          >
            <span className="text-xs text-gray-500">{selectedIds.size} selected</span>
            {/* WhatsApp Bulk Outreach */}
            <button
              id="leads-bulk-whatsapp-btn"
              onClick={() => setShowBulkWA(true)}
              className="btn-sm flex items-center gap-1.5 text-xs font-semibold text-white rounded-lg px-3 py-1.5"
              style={{ background: '#25D366' }}
            >
              <svg viewBox="0 0 24 24" fill="white" className="w-3 h-3">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                <path d="M12 0C5.373 0 0 5.373 0 12c0 2.107.546 4.09 1.5 5.822L.057 23.485c-.07.235.017.487.213.618.13.086.28.107.426.066l5.79-1.517A11.93 11.93 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.918 0-3.72-.512-5.27-1.41l-.377-.22-3.907 1.024 1.054-3.797-.247-.387A9.935 9.935 0 012 12c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10z"/>
              </svg>
              WhatsApp ({selectedIds.size})
            </button>
            <select
              onChange={(e) => {
                if (e.target.value) {
                  assignMutation.mutate({ ids: Array.from(selectedIds), assignedToId: e.target.value });
                  e.target.value = '';
                }
              }}
              className="input py-1 text-xs"
            >
              <option value="">Assign to...</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
            <button
              onClick={() => {
                if (confirm(`Delete ${selectedIds.size} leads?`)) {
                  deleteMutation.mutate(Array.from(selectedIds));
                }
              }}
              className="btn-danger btn-sm"
            >
              <Trash2 size={13} />
              Delete
            </button>
            <button onClick={() => setSelectedIds(new Set())} className="btn-ghost btn-sm">
              <X size={13} />
            </button>
          </motion.div>
        )}
      </div>

      {/* Filter Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="card p-4"
          >
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {[
                { key: 'status', label: 'Status', options: ['ACTIVE', 'INACTIVE', 'ARCHIVED'] },
                { key: 'priority', label: 'Priority', options: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] },
                { key: 'pipelineStage', label: 'Pipeline Stage', options: ['NEW', 'CONTACTED', 'EMAIL_SENT', 'OPENED', 'REPLIED', 'INTERESTED', 'MEETING_SCHEDULED', 'PROPOSAL_SENT', 'WON', 'LOST'] },
              ].map(({ key, label, options }) => (
                <div key={key} className="form-group">
                  <label className="label">{label}</label>
                  <select
                    value={filters[key] || ''}
                    onChange={(e) => {
                      const next = { ...filters };
                      if (e.target.value) next[key] = e.target.value;
                      else delete next[key];
                      setFilters(next);
                      setPage(1);
                    }}
                    className="input py-2 text-xs"
                  >
                    <option value="">All</option>
                    {options.map((o) => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                  </select>
                </div>
              ))}
              <div className="form-group">
                <label className="label">Assigned To</label>
                <select
                  value={filters.assignedToId || ''}
                  onChange={(e) => {
                    const next = { ...filters };
                    if (e.target.value) next.assignedToId = e.target.value;
                    else delete next.assignedToId;
                    setFilters(next);
                  }}
                  className="input py-2 text-xs"
                >
                  <option value="">Anyone</option>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => { setFilters({}); setPage(1); }}
                  className="btn-ghost btn-sm w-full"
                >
                  Clear All
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Table */}
      <div className="table-wrapper">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={24} className="animate-spin text-gray-300" />
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th className="w-10">
                  <button onClick={handleSelectAll} className="text-gray-400 hover:text-gray-600">
                    {selectedIds.size === leads.length && leads.length > 0
                      ? <CheckSquare size={14} className="text-primary-600" />
                      : <Square size={14} />
                    }
                  </button>
                </th>
                <th>Doctor / Clinic</th>
                <th>Specialization</th>
                <th>Contact</th>
                <th>City</th>
                <th>Rating</th>
                <th>Priority</th>
                <th>Stage</th>
                <th>Assigned To</th>
                <th>Added</th>
                <th className="w-20">Actions</th>
              </tr>
            </thead>
            <tbody>
              {leads.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center py-16 text-gray-400 text-sm">
                    No leads found.{' '}
                    <button onClick={() => setShowCreateForm(true)} className="text-primary-700 hover:underline font-medium">
                      Add your first lead
                    </button>{' '}
                    or{' '}
                    <button onClick={() => setShowImport(true)} className="text-primary-700 hover:underline font-medium">
                      import from Excel/CSV
                    </button>
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead.id} className={selectedIds.has(lead.id) ? 'bg-primary-50/30' : ''}>
                    <td>
                      <button onClick={() => handleSelect(lead.id)}>
                        {selectedIds.has(lead.id)
                          ? <CheckSquare size={14} className="text-primary-600" />
                          : <Square size={14} className="text-gray-300" />
                        }
                      </button>
                    </td>
                    <td>
                      <div>
                        <p className="font-medium text-gray-900 text-sm">{lead.doctorName}</p>
                        {lead.clinicName && <p className="text-xs text-gray-400">{lead.clinicName}</p>}
                      </div>
                    </td>
                    <td>
                      <span className="text-xs text-gray-600">{lead.specialization || '—'}</span>
                    </td>
                    <td>
                      <p className="text-xs text-gray-700">{lead.email}</p>
                      {lead.phone && <p className="text-xs text-gray-400">{lead.phone}</p>}
                    </td>
                    <td>
                      <span className="text-xs text-gray-600">{lead.city || '—'}</span>
                    </td>
                    <td>
                      {lead.googleRating ? (
                        <span className="text-xs text-gray-700 flex items-center gap-1">
                          <Star size={11} className="text-yellow-400 fill-current" />
                          {lead.googleRating}
                        </span>
                      ) : '—'}
                    </td>
                    <td>
                      <span className={`badge ${PRIORITY_COLORS[lead.priority]}`}>
                        {getPriorityIcon(lead.priority)}
                        <span className="ml-1">{lead.priority}</span>
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${STAGE_COLORS[lead.pipelineStage] || 'badge-gray'}`}>
                        {lead.pipelineStage.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      {lead.assignedTo ? (
                        <div className="flex items-center gap-1.5">
                          <div className="w-5 h-5 rounded-full bg-primary-200 flex items-center justify-center text-[10px] font-bold text-primary-800">
                            {lead.assignedTo.name.charAt(0)}
                          </div>
                          <span className="text-xs text-gray-600">{lead.assignedTo.name}</span>
                        </div>
                      ) : <span className="text-xs text-gray-400">Unassigned</span>}
                    </td>
                    <td>
                      <span className="text-xs text-gray-400">
                        {formatDistanceToNow(new Date(lead.createdAt), { addSuffix: true })}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-1">
                        <button
                          id={`leads-view-${lead.id}`}
                          onClick={() => navigate(`/leads/${lead.id}`)}
                          className="btn-icon text-gray-400 hover:text-gray-700"
                          title="View Profile"
                        >
                          <Eye size={14} />
                        </button>
                        {/* WhatsApp button */}
                        <button
                          id={`leads-whatsapp-${lead.id}`}
                          onClick={() => setWaLead(lead)}
                          title="Generate WhatsApp Message"
                          className="btn-icon hover:text-white transition-colors"
                          style={{ color: '#25D366' }}
                        >
                          <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
                            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                            <path d="M12 0C5.373 0 0 5.373 0 12c0 2.107.546 4.09 1.5 5.822L.057 23.485c-.07.235.017.487.213.618.13.086.28.107.426.066l5.79-1.517A11.93 11.93 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.918 0-3.72-.512-5.27-1.41l-.377-.22-3.907 1.024 1.054-3.797-.247-.387A9.935 9.935 0 012 12c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10z"/>
                          </svg>
                        </button>
                        <button
                          id={`leads-edit-${lead.id}`}
                          onClick={() => setEditingLead(lead)}
                          className="btn-icon text-gray-400 hover:text-gray-700"
                          title="Edit"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          id={`leads-delete-${lead.id}`}
                          onClick={() => {
                            if (confirm(`Delete ${lead.doctorName}?`)) {
                              deleteMutation.mutate([lead.id]);
                            }
                          }}
                          className="btn-icon text-gray-400 hover:text-red-500"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-400">
            Showing {(meta.page - 1) * meta.limit + 1}–{Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
          </p>
          <div className="flex items-center gap-1">
            <button
              disabled={!meta.hasPrevPage}
              onClick={() => setPage(page - 1)}
              className="btn-outline btn-sm disabled:opacity-50"
            >
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: Math.min(5, meta.totalPages) }, (_, i) => {
              const p = Math.max(1, Math.min(meta.totalPages - 4, page - 2)) + i;
              return (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`w-8 h-8 rounded-lg text-xs font-medium transition-all ${
                    p === page ? 'bg-primary-200 text-primary-800' : 'text-gray-500 hover:bg-gray-100'
                  }`}
                >
                  {p}
                </button>
              );
            })}
            <button
              disabled={!meta.hasNextPage}
              onClick={() => setPage(page + 1)}
              className="btn-outline btn-sm disabled:opacity-50"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <AnimatePresence>
        {(showCreateForm || editingLead) && (
          <LeadForm
            lead={editingLead}
            users={users}
            onClose={() => { setShowCreateForm(false); setEditingLead(null); }}
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: ['leads'] });
              setShowCreateForm(false);
              setEditingLead(null);
            }}
          />
        )}
        {showImport && (
          <LeadImport
            onClose={() => setShowImport(false)}
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: ['leads'] });
              setShowImport(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* Single-lead WhatsApp Drawer */}
      <AnimatePresence>
        {waLead && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center p-4"
            onClick={(e) => { if (e.target === e.currentTarget) setWaLead(null); }}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5"
            >
              <WhatsAppMessageCard
                lead={waLead}
                onClose={() => setWaLead(null)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bulk WhatsApp Outreach Panel */}
      <AnimatePresence>
        {showBulkWA && (
          <WhatsAppBulkOutreach
            leads={leads.filter((l) => selectedIds.has(l.id))}
            onClose={() => setShowBulkWA(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Lead Form Modal
 * Create or edit a lead
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Loader2, Save } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { leadsApi } from '../../services/api';
import { Lead, User } from '../../types';

interface LeadFormProps {
  lead?: Lead | null;
  users: User[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function LeadForm({ lead, users, onClose, onSuccess }: LeadFormProps) {
  const isEditing = !!lead;

  const [form, setForm] = useState({
    doctorName: lead?.doctorName || '',
    clinicName: lead?.clinicName || '',
    specialization: lead?.specialization || '',
    email: lead?.email || '',
    phone: lead?.phone || '',
    whatsapp: lead?.whatsapp || '',
    city: lead?.city || '',
    state: lead?.state || '',
    website: lead?.website || '',
    googleRating: lead?.googleRating?.toString() || '',
    reviews: lead?.reviews?.toString() || '',
    instagram: lead?.instagram || '',
    priority: lead?.priority || 'MEDIUM',
    pipelineStage: lead?.pipelineStage || 'NEW',
    assignedToId: lead?.assignedToId || '',
    notes: lead?.notes || '',
  });

  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: (data: typeof form) => {
      const payload = {
        ...data,
        googleRating: data.googleRating ? parseFloat(data.googleRating) : undefined,
        reviews: data.reviews ? parseInt(data.reviews) : undefined,
        assignedToId: data.assignedToId || undefined,
      };
      return isEditing ? leadsApi.update(lead!.id, payload) : leadsApi.create(payload);
    },
    onSuccess: () => onSuccess(),
    onError: (err: { response?: { data?: { message?: string } } }) => {
      setError(err.response?.data?.message || 'Failed to save lead');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.doctorName || !form.email) {
      setError('Doctor name and email are required');
      return;
    }
    setError('');
    mutation.mutate(form);
  };

  const fields = [
    { key: 'doctorName', label: 'Doctor Name *', type: 'text', required: true },
    { key: 'clinicName', label: 'Clinic Name', type: 'text' },
    { key: 'specialization', label: 'Specialization', type: 'text' },
    { key: 'email', label: 'Email *', type: 'email', required: true },
    { key: 'phone', label: 'Phone', type: 'text' },
    { key: 'whatsapp', label: 'WhatsApp', type: 'text' },
    { key: 'city', label: 'City', type: 'text' },
    { key: 'state', label: 'State', type: 'text' },
    { key: 'website', label: 'Website', type: 'url' },
    { key: 'googleRating', label: 'Google Rating', type: 'number' },
    { key: 'reviews', label: 'Number of Reviews', type: 'number' },
    { key: 'instagram', label: 'Instagram', type: 'text' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/30 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 20 }}
        className="relative bg-white rounded-2xl shadow-modal w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {isEditing ? 'Edit Lead' : 'Add New Lead'}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {isEditing ? `Editing ${lead?.doctorName}` : 'Fill in the lead information below'}
            </p>
          </div>
          <button onClick={onClose} className="btn-icon text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Basic Fields Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fields.map(({ key, label, type, required }) => (
              <div key={key} className="form-group">
                <label className="label">{label}</label>
                <input
                  type={type}
                  value={(form as Record<string, string>)[key]}
                  onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
                  className="input"
                  required={required}
                  placeholder={key === 'googleRating' ? '4.5' : key === 'website' ? 'https://' : ''}
                />
              </div>
            ))}
          </div>

          {/* Selects Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="form-group">
              <label className="label">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm((prev) => ({ ...prev, priority: e.target.value }))}
                className="input"
              >
                {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="label">Pipeline Stage</label>
              <select
                value={form.pipelineStage}
                onChange={(e) => setForm((prev) => ({ ...prev, pipelineStage: e.target.value }))}
                className="input"
              >
                {['NEW', 'CONTACTED', 'EMAIL_SENT', 'OPENED', 'REPLIED', 'INTERESTED', 'MEETING_SCHEDULED', 'PROPOSAL_SENT', 'WON', 'LOST'].map((s) => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="label">Assign To</label>
              <select
                value={form.assignedToId}
                onChange={(e) => setForm((prev) => ({ ...prev, assignedToId: e.target.value }))}
                className="input"
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Notes */}
          <div className="form-group">
            <label className="label">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
              className="input resize-none"
              rows={3}
              placeholder="Any additional notes about this lead..."
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? (
                <><Loader2 size={14} className="animate-spin" /> Saving...</>
              ) : (
                <><Save size={14} /> {isEditing ? 'Save Changes' : 'Create Lead'}</>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

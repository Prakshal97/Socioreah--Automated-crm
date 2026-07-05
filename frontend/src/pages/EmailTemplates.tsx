/**
 * Email Templates Page
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Copy, Trash2, Edit2, Loader2, X, Eye, Mail, Tag } from 'lucide-react';
import { templatesApi } from '../services/api';
import { EmailTemplate } from '../types';
import { formatDistanceToNow } from 'date-fns';

const VARIABLES = ['{{doctor_name}}', '{{clinic_name}}', '{{city}}', '{{specialization}}', '{{email}}', '{{google_rating}}', '{{reviews}}', '{{sender_name}}', '{{agency}}'];

export default function EmailTemplates() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<EmailTemplate | null>(null);
  const [form, setForm] = useState({ name: '', subject: '', body: '', preview: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['templates'],
    queryFn: () => templatesApi.getAll(),
  });
  const templates: EmailTemplate[] = data?.data?.data || [];

  const saveMutation = useMutation({
    mutationFn: (d: typeof form) => editingTemplate
      ? templatesApi.update(editingTemplate.id, d)
      : templatesApi.create(d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] });
      setShowForm(false);
      setEditingTemplate(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => templatesApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['templates'] }),
  });

  const duplicateMutation = useMutation({
    mutationFn: (id: string) => templatesApi.duplicate(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['templates'] }),
  });

  const openEdit = (template: EmailTemplate) => {
    setEditingTemplate(template);
    setForm({ name: template.name, subject: template.subject, body: template.body, preview: template.preview || '' });
    setShowForm(true);
  };

  const insertVariable = (variable: string) => {
    const textarea = document.getElementById('template-body') as HTMLTextAreaElement;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newBody = form.body.slice(0, start) + variable + form.body.slice(end);
      setForm((p) => ({ ...p, body: newBody }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Email Templates</h1>
          <p className="page-subtitle">{templates.length} saved templates with variable support</p>
        </div>
        <button onClick={() => { setEditingTemplate(null); setForm({ name: '', subject: '', body: '', preview: '' }); setShowForm(true); }} className="btn-primary btn-sm">
          <Plus size={14} /> New Template
        </button>
      </div>

      {/* Variable Reference */}
      <div className="card p-4">
        <p className="text-xs font-semibold text-gray-600 mb-2 flex items-center gap-1.5">
          <Tag size={13} />
          Available Variables
        </p>
        <div className="flex flex-wrap gap-2">
          {VARIABLES.map((v) => (
            <span key={v} className="px-2 py-1 bg-gray-100 text-gray-600 rounded font-mono text-xs border border-gray-200">
              {v}
            </span>
          ))}
        </div>
      </div>

      {/* Templates Grid */}
      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 size={24} className="animate-spin text-gray-300" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {templates.length === 0 && (
            <div className="col-span-full card p-12 text-center">
              <Mail size={32} className="text-gray-200 mx-auto mb-3" />
              <p className="text-sm text-gray-500">No templates yet</p>
              <button onClick={() => setShowForm(true)} className="btn-primary mt-4 btn-sm"><Plus size={14} /> Create Template</button>
            </div>
          )}
          {templates.map((template, i) => (
            <motion.div
              key={template.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="card p-5 space-y-3 hover:shadow-elevated transition-all"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">{template.name}</h3>
                  <p className="text-xs text-gray-400 mt-0.5">{template.subject}</p>
                </div>
              </div>

              {/* Body Preview */}
              <div className="p-3 bg-gray-50 rounded-lg text-xs text-gray-500 line-clamp-3"
                dangerouslySetInnerHTML={{ __html: template.body.substring(0, 150) + '...' }}
              />

              <p className="text-xs text-gray-300">
                {formatDistanceToNow(new Date(template.createdAt), { addSuffix: true })}
              </p>

              {/* Actions */}
              <div className="flex items-center gap-1 pt-1 border-t border-gray-50">
                <button onClick={() => setPreviewTemplate(template)} className="btn-ghost btn-sm flex-1 text-xs">
                  <Eye size={12} /> Preview
                </button>
                <button onClick={() => openEdit(template)} className="btn-ghost btn-sm flex-1 text-xs">
                  <Edit2 size={12} /> Edit
                </button>
                <button onClick={() => duplicateMutation.mutate(template.id)} className="btn-icon text-gray-400 hover:text-gray-700" title="Duplicate">
                  <Copy size={13} />
                </button>
                <button onClick={() => { if (confirm('Delete template?')) deleteMutation.mutate(template.id); }} className="btn-icon text-gray-400 hover:text-red-500" title="Delete">
                  <Trash2 size={13} />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Template Form Modal */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setShowForm(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}
              className="relative bg-white rounded-2xl shadow-modal w-full max-w-3xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white z-10">
                <h2 className="text-lg font-semibold">{editingTemplate ? 'Edit Template' : 'New Email Template'}</h2>
                <button onClick={() => setShowForm(false)} className="btn-icon text-gray-400"><X size={18} /></button>
              </div>
              <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(form); }} className="p-6 space-y-4">
                <div className="form-group">
                  <label className="label">Template Name *</label>
                  <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" required placeholder="e.g., Dermatologist Cold Email" />
                </div>
                <div className="form-group">
                  <label className="label">Subject Line *</label>
                  <input value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} className="input" required placeholder="Hey {{doctor_name}}, quick question about your digital presence" />
                </div>

                {/* Variable Palette */}
                <div>
                  <label className="label">Insert Variable</label>
                  <div className="flex flex-wrap gap-1">
                    {VARIABLES.map((v) => (
                      <button key={v} type="button" onClick={() => insertVariable(v)}
                        className="px-2 py-0.5 bg-primary-50 text-primary-700 rounded font-mono text-xs border border-primary-100 hover:bg-primary-100 transition-colors">
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label className="label">Email Body (HTML supported) *</label>
                  <textarea
                    id="template-body"
                    value={form.body}
                    onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
                    className="input resize-none font-mono text-xs"
                    rows={14}
                    required
                    placeholder="<p>Dear {{doctor_name}},</p>..."
                  />
                </div>

                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-outline flex-1">Cancel</button>
                  <button type="submit" disabled={saveMutation.isPending} className="btn-primary flex-1">
                    {saveMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : null}
                    {editingTemplate ? 'Save Changes' : 'Create Template'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* Preview Modal */}
        {previewTemplate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setPreviewTemplate(null)} />
            <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}
              className="relative bg-white rounded-2xl shadow-modal w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-6 border-b border-gray-100">
                <div>
                  <h2 className="text-lg font-semibold">{previewTemplate.name}</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Subject: {previewTemplate.subject}</p>
                </div>
                <button onClick={() => setPreviewTemplate(null)} className="btn-icon text-gray-400"><X size={18} /></button>
              </div>
              <div className="p-6">
                <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: previewTemplate.body }} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

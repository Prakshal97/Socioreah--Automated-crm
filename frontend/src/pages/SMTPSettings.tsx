/**
 * SMTP Settings Page
 * Configure email sending providers
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, CheckCircle, XCircle, Send, Loader2, Server, Star, X, Edit2 } from 'lucide-react';
import { settingsApi } from '../services/api';
import { SMTPConfig } from '../types';

const PROVIDERS = [
  { id: 'CUSTOM', label: 'Custom SMTP', icon: '🔧' },
  { id: 'GMAIL', label: 'Gmail', icon: '📧' },
  { id: 'ZOHO', label: 'Zoho Mail', icon: '📮' },
  { id: 'MAILGUN', label: 'Mailgun', icon: '🔫' },
  { id: 'AMAZON_SES', label: 'Amazon SES', icon: '☁️' },
];

const PROVIDER_DEFAULTS: Record<string, { host: string; port: number; encryption: string }> = {
  GMAIL: { host: 'smtp.gmail.com', port: 587, encryption: 'TLS' },
  ZOHO: { host: 'smtp.zoho.in', port: 587, encryption: 'TLS' },
  MAILGUN: { host: 'smtp.mailgun.org', port: 587, encryption: 'TLS' },
  AMAZON_SES: { host: 'email-smtp.us-east-1.amazonaws.com', port: 587, encryption: 'TLS' },
  CUSTOM: { host: '', port: 587, encryption: 'TLS' },
};

export default function SMTPSettings() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingConfig, setEditingConfig] = useState<SMTPConfig | null>(null);
  const [testEmail, setTestEmail] = useState('');
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [testingConfigId, setTestingConfigId] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '', provider: 'CUSTOM', host: '', port: '587',
    username: '', password: '', encryption: 'TLS',
    fromName: 'Sociocraft', fromEmail: '', isDefault: false,
  });

  const { data } = useQuery({
    queryKey: ['smtp-configs'],
    queryFn: () => settingsApi.getSMTPConfigs(),
  });

  const configs: SMTPConfig[] = data?.data?.data || [];

  const createMutation = useMutation({
    mutationFn: (d: typeof form) => editingConfig
      ? settingsApi.updateSMTP(editingConfig.id, { ...d, port: parseInt(d.port) })
      : settingsApi.createSMTP({ ...d, port: parseInt(d.port) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['smtp-configs'] });
      setShowForm(false);
      setEditingConfig(null);
      setForm({ name: '', provider: 'CUSTOM', host: '', port: '587', username: '', password: '', encryption: 'TLS', fromName: 'Sociocraft', fromEmail: '', isDefault: false });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => settingsApi.deleteSMTP(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['smtp-configs'] }),
  });

  const testMutation = useMutation({
    mutationFn: ({ id, email }: { id: string; email: string }) =>
      settingsApi.sendTestEmail(email, id),
    onSuccess: (res) => {
      setTestResult({ success: true, message: res.data.message });
      setTestingConfigId(null);
    },
    onError: () => {
      setTestResult({ success: false, message: 'Test failed. Check SMTP credentials.' });
      setTestingConfigId(null);
    },
  });

  const handleProviderChange = (provider: string) => {
    const defaults = PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS.CUSTOM;
    setForm((prev) => ({ ...prev, provider, ...defaults, port: defaults.port.toString() }));
  };

  const openEdit = (config: SMTPConfig) => {
    setEditingConfig(config);
    setForm({
      name: config.name, provider: config.provider, host: config.host,
      port: config.port.toString(), username: config.username, password: '',
      encryption: config.encryption, fromName: config.fromName,
      fromEmail: config.fromEmail, isDefault: config.isDefault,
    });
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Server size={20} className="text-gray-500" />
            SMTP Settings
          </h1>
          <p className="page-subtitle">Configure email providers for sending campaigns</p>
        </div>
        <button onClick={() => { setEditingConfig(null); setShowForm(true); }} className="btn-primary btn-sm">
          <Plus size={14} /> Add SMTP Config
        </button>
      </div>

      {/* Provider Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {configs.map((config) => (
          <motion.div
            key={config.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-5 space-y-4"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="text-2xl">
                  {PROVIDERS.find((p) => p.id === config.provider)?.icon || '🔧'}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">{config.name}</p>
                  <p className="text-xs text-gray-400">{config.provider}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {config.isDefault && (
                  <span className="badge badge-green"><Star size={10} className="mr-1" />Default</span>
                )}
                <button onClick={() => openEdit(config)} className="btn-icon text-gray-400 hover:text-gray-700">
                  <Edit2 size={14} />
                </button>
                <button
                  onClick={() => deleteMutation.mutate(config.id)}
                  className="btn-icon text-gray-400 hover:text-red-500"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div><span className="text-gray-400">Host:</span> <span className="font-medium text-gray-700">{config.host}</span></div>
              <div><span className="text-gray-400">Port:</span> <span className="font-medium text-gray-700">{config.port}</span></div>
              <div><span className="text-gray-400">From:</span> <span className="font-medium text-gray-700">{config.fromName}</span></div>
              <div><span className="text-gray-400">Encryption:</span> <span className="font-medium text-gray-700">{config.encryption}</span></div>
            </div>

            {/* Test Email Section */}
            <div className="border-t border-gray-50 pt-3">
              <div className="flex gap-2">
                <input
                  type="email"
                  value={testingConfigId === config.id ? testEmail : ''}
                  onChange={(e) => { setTestEmail(e.target.value); setTestingConfigId(config.id); }}
                  placeholder="Send test to..."
                  className="input flex-1 text-xs py-1.5"
                  onFocus={() => setTestingConfigId(config.id)}
                />
                <button
                  onClick={() => {
                    if (!testEmail) return;
                    setTestResult(null);
                    testMutation.mutate({ id: config.id, email: testEmail });
                  }}
                  disabled={testMutation.isPending && testingConfigId === config.id}
                  className="btn-outline btn-sm"
                >
                  {testMutation.isPending && testingConfigId === config.id
                    ? <Loader2 size={12} className="animate-spin" />
                    : <Send size={12} />
                  }
                </button>
              </div>
              {testResult && testingConfigId === config.id && (
                <div className={`flex items-center gap-1.5 text-xs mt-2 ${testResult.success ? 'text-green-600' : 'text-red-500'}`}>
                  {testResult.success ? <CheckCircle size={12} /> : <XCircle size={12} />}
                  {testResult.message}
                </div>
              )}
            </div>
          </motion.div>
        ))}

        {configs.length === 0 && (
          <div className="col-span-full card p-12 text-center">
            <Server size={32} className="text-gray-200 mx-auto mb-3" />
            <p className="text-sm text-gray-500">No SMTP configurations yet</p>
            <p className="text-xs text-gray-400 mt-1">Add a configuration to start sending emails</p>
            <button onClick={() => setShowForm(true)} className="btn-primary mt-4">
              <Plus size={14} /> Add SMTP Config
            </button>
          </div>
        )}
      </div>

      {/* SMTP Form Modal */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/30 backdrop-blur-sm"
              onClick={() => setShowForm(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 20 }}
              className="relative bg-white rounded-2xl shadow-modal w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between p-6 border-b border-gray-100">
                <h2 className="text-lg font-semibold">{editingConfig ? 'Edit SMTP Config' : 'Add SMTP Configuration'}</h2>
                <button onClick={() => setShowForm(false)} className="btn-icon text-gray-400">
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(form); }} className="p-6 space-y-4">
                {/* Provider Selector */}
                <div className="form-group">
                  <label className="label">Email Provider</label>
                  <div className="grid grid-cols-5 gap-2">
                    {PROVIDERS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleProviderChange(p.id)}
                        className={`p-2 rounded-lg text-center border transition-all ${
                          form.provider === p.id
                            ? 'border-primary-300 bg-primary-50'
                            : 'border-gray-100 hover:border-gray-200'
                        }`}
                      >
                        <div className="text-lg">{p.icon}</div>
                        <p className="text-[10px] text-gray-500 mt-0.5">{p.label.split(' ')[0]}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="form-group col-span-2">
                    <label className="label">Configuration Name</label>
                    <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="e.g., Zoho Production" required />
                  </div>
                  <div className="form-group">
                    <label className="label">SMTP Host</label>
                    <input value={form.host} onChange={(e) => setForm((p) => ({ ...p, host: e.target.value }))} className="input" placeholder="smtp.example.com" required />
                  </div>
                  <div className="form-group">
                    <label className="label">Port</label>
                    <input type="number" value={form.port} onChange={(e) => setForm((p) => ({ ...p, port: e.target.value }))} className="input" required />
                  </div>
                  <div className="form-group col-span-2">
                    <label className="label">Username / Email</label>
                    <input type="email" value={form.username} onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))} className="input" required />
                  </div>
                  <div className="form-group col-span-2">
                    <label className="label">Password / App Password</label>
                    <input type="password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} className="input" placeholder={editingConfig ? 'Leave blank to keep current' : ''} />
                  </div>
                  <div className="form-group">
                    <label className="label">Encryption</label>
                    <select value={form.encryption} onChange={(e) => setForm((p) => ({ ...p, encryption: e.target.value }))} className="input">
                      {['NONE', 'TLS', 'SSL', 'STARTTLS'].map((e) => <option key={e} value={e}>{e}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="label">From Name</label>
                    <input value={form.fromName} onChange={(e) => setForm((p) => ({ ...p, fromName: e.target.value }))} className="input" placeholder="Sociocraft" required />
                  </div>
                  <div className="form-group col-span-2">
                    <label className="label">From Email</label>
                    <input type="email" value={form.fromEmail} onChange={(e) => setForm((p) => ({ ...p, fromEmail: e.target.value }))} className="input" placeholder="hello@sociocraft.in" required />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input type="checkbox" id="isDefault" checked={form.isDefault} onChange={(e) => setForm((p) => ({ ...p, isDefault: e.target.checked }))} className="rounded" />
                  <label htmlFor="isDefault" className="text-sm text-gray-600 cursor-pointer">Set as default SMTP configuration</label>
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-outline flex-1">Cancel</button>
                  <button type="submit" disabled={createMutation.isPending} className="btn-primary flex-1">
                    {createMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : null}
                    {editingConfig ? 'Save Changes' : 'Add Configuration'}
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

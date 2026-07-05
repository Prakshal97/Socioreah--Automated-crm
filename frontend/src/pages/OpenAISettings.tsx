/**
 * OpenAI Settings Page
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Sparkles, Save, CheckCircle, XCircle, Loader2, Eye, EyeOff, TestTube } from 'lucide-react';
import { aiApi } from '../services/api';

const MODELS = [
  { id: 'gpt-4o-mini', label: 'GPT-4o Mini', desc: 'Fast and efficient (recommended)' },
  { id: 'gpt-4o', label: 'GPT-4o', desc: 'Most capable, slower' },
  { id: 'gpt-4-turbo', label: 'GPT-4 Turbo', desc: 'Powerful, cost-effective' },
  { id: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo', desc: 'Fastest, least expensive' },
];

const DEFAULT_PROMPT = `You are an expert healthcare digital marketing specialist at Sociocraft, a digital marketing agency in India.
Your task is to write highly personalized, professional cold outreach emails to doctors and clinic owners.
The emails should highlight specific digital marketing opportunities for their practice.
Focus on:
1. Their specific digital presence gaps (no website, low Google reviews, no social media)
2. How Sociocraft can help improve their patient acquisition
3. Specific, measurable outcomes we've achieved for similar practices
Keep emails concise (150-200 words), personalized, and focused on value.
Always end with a clear, low-friction call-to-action.`;

export default function OpenAISettings() {
  const queryClient = useQueryClient();
  const [showApiKey, setShowApiKey] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const { data } = useQuery({
    queryKey: ['ai-config'],
    queryFn: () => aiApi.getConfig(),
  });

  const existingConfig = data?.data?.data;

  const [form, setForm] = useState({
    apiKey: '',
    model: existingConfig?.model || 'gpt-4o-mini',
    temperature: existingConfig?.temperature || 0.7,
    maxTokens: existingConfig?.maxTokens || 1000,
    systemPrompt: existingConfig?.systemPrompt || DEFAULT_PROMPT,
  });

  // Update form when config loads
  if (existingConfig && !form.apiKey && form.model === 'gpt-4o-mini') {
    setForm({
      apiKey: '',
      model: existingConfig.model,
      temperature: existingConfig.temperature,
      maxTokens: existingConfig.maxTokens,
      systemPrompt: existingConfig.systemPrompt,
    });
  }

  const saveMutation = useMutation({
    mutationFn: (d: typeof form) => aiApi.saveConfig(d),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ai-config'] }),
  });

  const testMutation = useMutation({
    mutationFn: () => aiApi.testConnection(),
    onSuccess: (res) => {
      setTestResult({ success: true, message: `Connected to ${res.data.data?.model || 'OpenAI'}` });
    },
    onError: () => {
      setTestResult({ success: false, message: 'Connection failed. Check your API key.' });
    },
  });

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Sparkles size={20} className="text-primary-500" />
            OpenAI Settings
          </h1>
          <p className="page-subtitle">Configure AI for email generation and lead scoring</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Config Form */}
        <div className="lg:col-span-2 space-y-5">
          {/* API Key */}
          <div className="card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-gray-800">API Key</h3>
            <div className="relative">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={form.apiKey}
                onChange={(e) => setForm((p) => ({ ...p, apiKey: e.target.value }))}
                className="input pr-10"
                placeholder={existingConfig?.apiKey ? `Current: ${existingConfig.apiKey}` : 'sk-...'}
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              >
                {showApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <p className="text-xs text-gray-400">
              Leave blank to keep the current API key. Get your key from{' '}
              <a href="https://platform.openai.com" target="_blank" rel="noreferrer" className="text-primary-700 hover:underline">
                platform.openai.com
              </a>
            </p>
          </div>

          {/* Model Selection */}
          <div className="card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-gray-800">Model</h3>
            <div className="grid grid-cols-2 gap-2">
              {MODELS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setForm((p) => ({ ...p, model: m.id }))}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    form.model === m.id
                      ? 'border-primary-300 bg-primary-50'
                      : 'border-gray-100 hover:border-gray-200'
                  }`}
                >
                  <p className="text-sm font-medium text-gray-800">{m.label}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{m.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Temperature + Max Tokens */}
          <div className="card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-gray-800">Generation Parameters</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="form-group">
                <label className="label">Temperature: {form.temperature}</label>
                <input
                  type="range" min="0" max="1" step="0.1"
                  value={form.temperature}
                  onChange={(e) => setForm((p) => ({ ...p, temperature: parseFloat(e.target.value) }))}
                  className="w-full accent-primary-500"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>Conservative (0)</span>
                  <span>Creative (1)</span>
                </div>
              </div>
              <div className="form-group">
                <label className="label">Max Tokens</label>
                <input
                  type="number" min="100" max="4000" step="100"
                  value={form.maxTokens}
                  onChange={(e) => setForm((p) => ({ ...p, maxTokens: parseInt(e.target.value) }))}
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* System Prompt */}
          <div className="card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-800">System Prompt</h3>
              <button
                onClick={() => setForm((p) => ({ ...p, systemPrompt: DEFAULT_PROMPT }))}
                className="btn-ghost btn-sm text-xs"
              >
                Reset to Default
              </button>
            </div>
            <textarea
              value={form.systemPrompt}
              onChange={(e) => setForm((p) => ({ ...p, systemPrompt: e.target.value }))}
              className="input resize-none font-mono text-xs"
              rows={10}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={() => testMutation.mutate()}
              disabled={testMutation.isPending}
              className="btn-outline flex-1"
            >
              {testMutation.isPending
                ? <Loader2 size={14} className="animate-spin" />
                : <TestTube size={14} />
              }
              Test Connection
            </button>
            <button
              onClick={() => saveMutation.mutate(form)}
              disabled={saveMutation.isPending}
              className="btn-primary flex-1"
            >
              {saveMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              Save Settings
            </button>
          </div>

          {/* Test Result */}
          {testResult && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex items-center gap-2 p-3 rounded-lg text-sm ${
                testResult.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
              }`}
            >
              {testResult.success ? <CheckCircle size={14} /> : <XCircle size={14} />}
              {testResult.message}
            </motion.div>
          )}

          {saveMutation.isSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 p-3 bg-green-50 text-green-700 rounded-lg text-sm"
            >
              <CheckCircle size={14} />
              OpenAI settings saved successfully!
            </motion.div>
          )}
        </div>

        {/* Info Panel */}
        <div className="space-y-4">
          <div className="card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-gray-800">How AI is Used</h3>
            <ul className="space-y-2 text-xs text-gray-500">
              {[
                'Generate personalized cold emails based on lead data',
                'Score leads by digital marketing opportunity',
                'Suggest follow-up strategies',
                'Analyze website and social media gaps',
                'Customize email tone and length',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-primary-400 mt-0.5">✦</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-5 bg-gradient-to-br from-primary-50 to-white space-y-2">
            <p className="text-xs font-semibold text-gray-700">Cost Estimate</p>
            <p className="text-xs text-gray-500">
              GPT-4o Mini: ~$0.0003 per email<br />
              100 emails ≈ $0.03<br />
              1,000 emails ≈ $0.30
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

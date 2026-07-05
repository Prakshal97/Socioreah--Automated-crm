/**
 * AI Prompt Builder Page
 * Generate personalized cold emails with OpenAI integration
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Sparkles, RefreshCw, Copy, Check, Send, Wand2,
  ChevronDown, Globe, Star, MessageSquare, Loader2, Settings
} from 'lucide-react';
import { aiApi, leadsApi, emailsApi, templatesApi } from '../services/api';
import { Lead } from '../types';

const TONES = [
  { id: 'professional', label: 'Professional', desc: 'Business-like and direct' },
  { id: 'friendly', label: 'Friendly', desc: 'Warm and personable' },
  { id: 'formal', label: 'Formal', desc: 'Highly formal language' },
  { id: 'short', label: 'Short', desc: 'Under 100 words' },
  { id: 'long', label: 'Long', desc: '200-300 words detailed' },
];

interface GeneratedEmail {
  subject: string;
  body: string;
  plainText?: string;
}

export default function AIPromptBuilder() {
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [searchLead, setSearchLead] = useState('');
  const [showLeadDropdown, setShowLeadDropdown] = useState(false);
  const [tone, setTone] = useState('professional');
  const [additionalContext, setAdditionalContext] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [generatedEmail, setGeneratedEmail] = useState<GeneratedEmail | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'compose' | 'config'>('compose');

  const [sendingEmail, setSendingEmail] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);

  // Manual lead form
  const [manualForm, setManualForm] = useState({
    doctorName: '', clinicName: '', city: '',
    specialization: '', website: '', googleRating: '', reviews: '', email: '',
  });

  const handleSendEmail = async () => {
    if (!generatedEmail) return;
    
    let toEmail = '';
    let leadId: string | undefined = undefined;
    
    if (useManual) {
      toEmail = manualForm.email || '';
      if (!toEmail) {
        const inputEmail = window.prompt("Please enter the recipient's email address:");
        if (!inputEmail) return;
        toEmail = inputEmail;
      }
    } else {
      if (!selectedLead) return;
      toEmail = selectedLead.email;
      leadId = selectedLead.id;
    }

    if (!toEmail) {
      alert("No email address provided.");
      return;
    }

    setSendingEmail(true);
    try {
      await emailsApi.sendDirect({
        to: toEmail,
        subject: generatedEmail.subject,
        html: generatedEmail.body,
        leadId
      });
      alert('Email sent successfully!');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to send email. Check your SMTP settings.');
    } finally {
      setSendingEmail(false);
    }
  };

  const handleSaveAsTemplate = async () => {
    if (!generatedEmail) return;

    const name = window.prompt("Enter a name for this template:", "AI Generated Outreach");
    if (!name) return;

    setSavingTemplate(true);
    try {
      await templatesApi.create({
        name,
        subject: generatedEmail.subject,
        body: generatedEmail.body
      });
      alert('Template saved successfully!');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to save template');
    } finally {
      setSavingTemplate(false);
    }
  };

  const [useManual, setUseManual] = useState(false);

  const { data: leadsData } = useQuery({
    queryKey: ['leads-search', searchLead],
    queryFn: () => leadsApi.getAll({ search: searchLead, limit: 10 }),
    enabled: searchLead.length > 1,
  });

  const { data: aiConfigData } = useQuery({
    queryKey: ['ai-config'],
    queryFn: () => aiApi.getConfig(),
  });

  const leads: Lead[] = leadsData?.data?.data || [];

  const generateMutation = useMutation({
    mutationFn: (data: object) => aiApi.generateEmail(data),
    onSuccess: (res) => {
      setGeneratedEmail(res.data.data);
    },
  });

  const handleGenerate = () => {
    const payload = useManual
      ? {
          doctorName: manualForm.doctorName,
          clinicName: manualForm.clinicName,
          city: manualForm.city,
          specialization: manualForm.specialization,
          website: manualForm.website || undefined,
          googleRating: manualForm.googleRating ? parseFloat(manualForm.googleRating) : undefined,
          reviews: manualForm.reviews ? parseInt(manualForm.reviews) : undefined,
          tone,
          additionalContext: additionalContext || undefined,
          customPrompt: customPrompt || undefined,
        }
      : {
          doctorName: selectedLead?.doctorName,
          clinicName: selectedLead?.clinicName,
          city: selectedLead?.city,
          specialization: selectedLead?.specialization,
          website: selectedLead?.website,
          googleRating: selectedLead?.googleRating,
          reviews: selectedLead?.reviews,
          tone,
          additionalContext: additionalContext || undefined,
          customPrompt: customPrompt || undefined,
        };

    if (!payload.doctorName) return;
    generateMutation.mutate(payload);
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const aiConfig = aiConfigData?.data?.data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Sparkles size={22} className="text-primary-500" />
            AI Email Generator
          </h1>
          <p className="page-subtitle">Generate personalized cold emails using OpenAI</p>
        </div>
        <div className="flex items-center gap-2">
          {aiConfig ? (
            <span className="badge badge-green">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5" />
              {aiConfig.model} connected
            </span>
          ) : (
            <span className="badge badge-red">OpenAI not configured</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Panel — Input */}
        <div className="space-y-4">
          {/* Tab Toggle */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setUseManual(false)}
              className={`btn-sm flex-1 ${!useManual ? 'btn-primary' : 'btn-outline'}`}
            >
              Select Lead from CRM
            </button>
            <button
              onClick={() => setUseManual(true)}
              className={`btn-sm flex-1 ${useManual ? 'btn-primary' : 'btn-outline'}`}
            >
              Enter Manually
            </button>
          </div>

          {!useManual ? (
            /* Lead Selector */
            <div className="card p-4 space-y-3">
              <h3 className="text-sm font-semibold text-gray-800">Select Lead</h3>
              <div className="relative">
                <input
                  type="text"
                  value={searchLead}
                  onChange={(e) => { setSearchLead(e.target.value); setShowLeadDropdown(true); }}
                  onFocus={() => setShowLeadDropdown(true)}
                  placeholder="Search by doctor name or email..."
                  className="input"
                />
                {showLeadDropdown && leads.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-100 rounded-xl shadow-modal z-10 max-h-48 overflow-y-auto">
                    {leads.map((lead) => (
                      <div
                        key={lead.id}
                        onClick={() => {
                          setSelectedLead(lead);
                          setSearchLead(lead.doctorName);
                          setShowLeadDropdown(false);
                        }}
                        className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-50 last:border-0"
                      >
                        <p className="text-sm font-medium text-gray-800">{lead.doctorName}</p>
                        <p className="text-xs text-gray-400">{lead.clinicName} • {lead.city}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {selectedLead && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3 bg-primary-50 rounded-lg border border-primary-100"
                >
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div><span className="text-gray-400">Doctor:</span> <span className="font-medium">{selectedLead.doctorName}</span></div>
                    <div><span className="text-gray-400">Clinic:</span> <span className="font-medium">{selectedLead.clinicName || '—'}</span></div>
                    <div><span className="text-gray-400">City:</span> <span className="font-medium">{selectedLead.city || '—'}</span></div>
                    <div><span className="text-gray-400">Specialty:</span> <span className="font-medium">{selectedLead.specialization || '—'}</span></div>
                    {selectedLead.googleRating && (
                      <div><span className="text-gray-400">Rating:</span> <span className="font-medium flex items-center gap-1">
                        <Star size={10} className="text-yellow-400 fill-current" />{selectedLead.googleRating}
                      </span></div>
                    )}
                    <div><span className="text-gray-400">Website:</span> <span className="font-medium">{selectedLead.website ? '✅' : '❌ None'}</span></div>
                  </div>
                </motion.div>
              )}
            </div>
          ) : (
            /* Manual Form */
            <div className="card p-4 space-y-3">
              <h3 className="text-sm font-semibold text-gray-800">Lead Information</h3>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'doctorName', label: 'Doctor Name *', placeholder: 'Dr. Sharma' },
                  { key: 'email', label: 'Email Address', placeholder: 'doctor@example.com' },
                  { key: 'clinicName', label: 'Clinic Name', placeholder: 'City Clinic' },
                  { key: 'specialization', label: 'Specialization', placeholder: 'Dermatologist' },
                  { key: 'city', label: 'City', placeholder: 'Mumbai' },
                  { key: 'website', label: 'Website', placeholder: 'https://...' },
                  { key: 'googleRating', label: 'Google Rating', placeholder: '4.5' },
                  { key: 'reviews', label: 'Reviews Count', placeholder: '120' },
                ].map(({ key, label, placeholder }) => (
                  <div key={key} className="form-group">
                    <label className="label">{label}</label>
                    <input
                      type="text"
                      value={(manualForm as Record<string, string>)[key]}
                      onChange={(e) => setManualForm((prev) => ({ ...prev, [key]: e.target.value }))}
                      className="input"
                      placeholder={placeholder}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tone Selector */}
          <div className="card p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-800">Email Tone</h3>
            <div className="grid grid-cols-5 gap-2">
              {TONES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTone(t.id)}
                  className={`p-2 rounded-lg text-center border transition-all ${
                    tone === t.id
                      ? 'border-primary-300 bg-primary-50 text-primary-800'
                      : 'border-gray-100 hover:border-gray-200 text-gray-500'
                  }`}
                >
                  <p className="text-xs font-medium">{t.label}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5 hidden sm:block">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Additional Context */}
          <div className="card p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-800">Additional Context</h3>
            <div className="form-group">
              <textarea
                value={additionalContext}
                onChange={(e) => setAdditionalContext(e.target.value)}
                className="input resize-none"
                rows={2}
                placeholder="Any specific points to mention? (e.g., seasonal offer, specific service)"
              />
            </div>
            <div className="form-group">
              <label className="label">Custom Instructions (optional)</label>
              <textarea
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                className="input resize-none"
                rows={2}
                placeholder="Override AI instructions for this email..."
              />
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={generateMutation.isPending || (!selectedLead && !manualForm.doctorName)}
            className="btn-primary w-full py-3"
          >
            {generateMutation.isPending ? (
              <><Loader2 size={16} className="animate-spin" /> Generating with AI...</>
            ) : (
              <><Wand2 size={16} /> Generate Email</>
            )}
          </button>
        </div>

        {/* Right Panel — Output */}
        <div className="space-y-4">
          <AnimatePresence>
            {!generatedEmail ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="card p-12 flex flex-col items-center justify-center text-center h-full min-h-[400px]"
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center mb-4">
                  <Sparkles size={28} className="text-primary-600" />
                </div>
                <h3 className="text-base font-semibold text-gray-800">Ready to Generate</h3>
                <p className="text-sm text-gray-400 mt-2 max-w-xs">
                  Fill in the lead information and click "Generate Email" to create a personalized cold email.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="result"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-4"
              >
                {/* Subject */}
                <div className="card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <label className="label mb-0">Email Subject</label>
                    <button
                      onClick={() => handleCopy(generatedEmail.subject)}
                      className="btn-ghost btn-sm text-xs"
                    >
                      {copied ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
                    </button>
                  </div>
                  <p className="text-sm font-medium text-gray-800 bg-gray-50 p-2 rounded-lg">
                    {generatedEmail.subject}
                  </p>
                </div>

                {/* Body */}
                <div className="card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <label className="label mb-0">Email Body</label>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleGenerate}
                        disabled={generateMutation.isPending}
                        className="btn-ghost btn-sm text-xs"
                      >
                        <RefreshCw size={12} className={generateMutation.isPending ? 'animate-spin' : ''} />
                        Regenerate
                      </button>
                      <button
                        onClick={() => handleCopy(generatedEmail.body)}
                        className="btn-ghost btn-sm text-xs"
                      >
                        <Copy size={12} />
                        Copy
                      </button>
                    </div>
                  </div>
                  <div
                    className="prose prose-sm max-w-none p-3 bg-gray-50 rounded-lg text-sm text-gray-700 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: generatedEmail.body }}
                  />
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                  <button 
                    onClick={handleSaveAsTemplate}
                    disabled={savingTemplate}
                    className="btn-outline flex-1 btn-sm flex items-center justify-center gap-1.5"
                  >
                    {savingTemplate ? <Loader2 size={14} className="animate-spin" /> : <MessageSquare size={14} />}
                    Save as Template
                  </button>
                  <button 
                    onClick={handleSendEmail}
                    disabled={sendingEmail}
                    className="btn-primary flex-1 btn-sm flex items-center justify-center gap-1.5"
                  >
                    {sendingEmail ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                    Send Email
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

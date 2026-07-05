/**
 * WhatsApp Bulk Outreach Panel
 * Generates unique AI messages for multiple leads.
 * User opens each WhatsApp manually — never auto-opens tabs.
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation } from '@tanstack/react-query';
import {
  X, Sparkles, ExternalLink, CheckCheck, Loader2,
  AlertCircle, MessageSquare, ChevronDown, ChevronUp
} from 'lucide-react';
import { whatsappApi } from '../../services/api';
import type { Lead, GeneratedWhatsApp, WhatsAppTone } from '../../types';
import WhatsAppToneSelector from './WhatsAppToneSelector';

interface BulkResult {
  leadId: string;
  result?: GeneratedWhatsApp;
  error?: string;
  expanded: boolean;
  openedInWA: boolean;
}

interface WhatsAppBulkOutreachProps {
  leads: Lead[];
  onClose: () => void;
}

export default function WhatsAppBulkOutreach({ leads, onClose }: WhatsAppBulkOutreachProps) {
  const [tone, setTone] = useState<WhatsAppTone>('friendly');
  const [customInstructions, setCustomInstructions] = useState('');
  const [results, setResults] = useState<BulkResult[]>([]);
  const [generated, setGenerated] = useState(false);

  const bulkMutation = useMutation({
    mutationFn: () =>
      whatsappApi.bulkGenerate({
        leadIds: leads.map((l) => l.id),
        tone,
        customInstructions,
      }),
    onSuccess: (resp) => {
      const data: { leadId: string; result?: GeneratedWhatsApp; error?: string }[] =
        resp.data?.data || [];
      setResults(
        data.map((d) => ({
          ...d,
          expanded: false,
          openedInWA: false,
        }))
      );
      setGenerated(true);
    },
  });

  const handleOpenWA = (item: BulkResult) => {
    if (!item.result) return;
    const lead = leads.find((l) => l.id === item.leadId);
    const phone = lead?.whatsapp || lead?.phone || '';
    if (!phone) return;
    const normalized = phone.replace(/[\s\-().]/g, '').replace(/^\+/, '').replace(/^0/, '');
    const finalPhone = normalized.length === 10 ? '91' + normalized : normalized;
    const encoded = encodeURIComponent(item.result.message);
    window.open(`https://wa.me/${finalPhone}?text=${encoded}`, '_blank');
    whatsappApi.markOpened(item.result.id);
    setResults((prev) =>
      prev.map((r) => (r.leadId === item.leadId ? { ...r, openedInWA: true } : r))
    );
  };

  const toggleExpand = (leadId: string) => {
    setResults((prev) =>
      prev.map((r) => (r.leadId === leadId ? { ...r, expanded: !r.expanded } : r))
    );
  };

  const successCount = results.filter((r) => r.result).length;
  const errorCount = results.filter((r) => r.error).length;
  const openedCount = results.filter((r) => r.openedInWA).length;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-end z-50">
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="h-full w-full max-w-lg bg-white shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#25D366] flex items-center justify-center shadow-sm">
              <svg viewBox="0 0 24 24" fill="white" className="w-5 h-5">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
                <path d="M12 0C5.373 0 0 5.373 0 12c0 2.107.546 4.09 1.5 5.822L.057 23.485c-.07.235.017.487.213.618.13.086.28.107.426.066l5.79-1.517A11.93 11.93 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.918 0-3.72-.512-5.27-1.41l-.377-.22-3.907 1.024 1.054-3.797-.247-.387A9.935 9.935 0 012 12c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">Bulk WhatsApp Outreach</p>
              <p className="text-xs text-gray-400">{leads.length} leads selected</p>
            </div>
          </div>
          <button
            id="wa-bulk-close"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Config (hidden after generation) */}
        <AnimatePresence>
          {!generated && (
            <motion.div
              initial={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="px-5 py-4 border-b border-gray-100 space-y-4 flex-shrink-0 overflow-hidden"
            >
              <WhatsAppToneSelector value={tone} onChange={setTone} />
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Custom Instructions
                </label>
                <input
                  id="wa-bulk-instructions"
                  type="text"
                  placeholder="e.g. Focus on website redesign..."
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  className="input text-sm"
                />
              </div>
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-100 text-xs text-amber-700">
                <strong>Note:</strong> Each lead gets a unique, personalized message. You open WhatsApp one by one.
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Progress bar after generation */}
        {generated && (
          <div className="px-5 py-3 border-b border-gray-100 flex-shrink-0">
            <div className="flex items-center justify-between text-xs mb-2">
              <div className="flex gap-3">
                <span className="text-green-600 font-medium">✓ {successCount} Generated</span>
                {errorCount > 0 && <span className="text-red-500">✗ {errorCount} Failed</span>}
                <span className="text-[#25D366] font-medium">↗ {openedCount} Opened</span>
              </div>
              <span className="text-gray-400">{openedCount}/{successCount} opened</span>
            </div>
            <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-[#25D366]"
                initial={{ width: 0 }}
                animate={{ width: `${successCount > 0 ? (openedCount / successCount) * 100 : 0}%` }}
                transition={{ duration: 0.4 }}
              />
            </div>
          </div>
        )}

        {/* Lead list */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2">
          {!generated ? (
            // Pre-generate: show lead chips
            <div className="space-y-1.5">
              {leads.map((lead, i) => (
                <motion.div
                  key={lead.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-center justify-between p-3 rounded-xl border border-gray-100 bg-gray-50"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-800">{lead.doctorName}</p>
                    <p className="text-xs text-gray-400">
                      {lead.clinicName || lead.specialization || ''}
                      {(lead.whatsapp || lead.phone) && (
                        <span className="ml-2 text-[#25D366]">· {lead.whatsapp || lead.phone}</span>
                      )}
                    </p>
                  </div>
                  {!lead.whatsapp && !lead.phone && (
                    <span className="text-[10px] text-red-400 flex items-center gap-1">
                      <AlertCircle size={10} />
                      No phone
                    </span>
                  )}
                </motion.div>
              ))}
            </div>
          ) : (
            // Post-generate: show results
            <div className="space-y-2">
              {results.map((item, i) => {
                const lead = leads.find((l) => l.id === item.leadId);
                return (
                  <motion.div
                    key={item.leadId}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className={`rounded-xl border overflow-hidden transition-colors ${
                      item.error
                        ? 'border-red-200 bg-red-50'
                        : item.openedInWA
                        ? 'border-[#25D366]/30 bg-[#25D366]/5'
                        : 'border-gray-100 bg-white'
                    }`}
                  >
                    <div className="p-3 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-gray-800 truncate">
                            {lead?.doctorName}
                          </p>
                          {item.openedInWA && (
                            <CheckCheck size={13} className="text-[#25D366] flex-shrink-0" />
                          )}
                        </div>
                        {item.result && (
                          <p className="text-xs text-gray-400 truncate mt-0.5">
                            {item.result.message.slice(0, 60)}...
                          </p>
                        )}
                        {item.error && (
                          <p className="text-xs text-red-500 mt-0.5">{item.error}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {item.result && (
                          <>
                            <button
                              id={`wa-bulk-expand-${item.leadId}`}
                              onClick={() => toggleExpand(item.leadId)}
                              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 transition-colors"
                            >
                              {item.expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                            </button>
                            <button
                              id={`wa-bulk-open-${item.leadId}`}
                              onClick={() => handleOpenWA(item)}
                              className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors ${
                                item.openedInWA
                                  ? 'bg-gray-100 text-gray-400'
                                  : 'bg-[#25D366] text-white hover:bg-[#128C7E]'
                              }`}
                            >
                              <ExternalLink size={11} />
                              {item.openedInWA ? 'Opened' : 'Open WA'}
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Expanded message preview */}
                    <AnimatePresence>
                      {item.expanded && item.result && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="px-3 pb-3">
                            <div className="bg-[#ECE5DD] rounded-lg p-3">
                              <div className="bg-white rounded-lg rounded-tl-none px-3 py-2 shadow-sm max-w-[90%]">
                                <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-wrap">
                                  {item.result.message}
                                </p>
                              </div>
                            </div>
                            <p className="text-[10px] text-gray-400 mt-1.5">
                              {item.result.wordCount} words · {item.result.characterCount} chars
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-100 flex-shrink-0">
          {!generated ? (
            <button
              id="wa-bulk-generate-btn"
              onClick={() => bulkMutation.mutate()}
              disabled={bulkMutation.isPending}
              className="btn btn-primary w-full gap-2"
            >
              {bulkMutation.isPending ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Generating {leads.length} unique messages...
                </>
              ) : (
                <>
                  <Sparkles size={15} />
                  Generate {leads.length} AI Messages
                </>
              )}
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                id="wa-bulk-regenerate"
                onClick={() => { setGenerated(false); setResults([]); }}
                className="btn btn-secondary flex-1 gap-1.5 text-sm"
              >
                <MessageSquare size={14} />
                Start Over
              </button>
              <button
                id="wa-bulk-done"
                onClick={onClose}
                className="btn btn-primary flex-1 text-sm"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

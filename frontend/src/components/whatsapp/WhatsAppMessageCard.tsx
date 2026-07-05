/**
 * WhatsApp Message Card
 * Full-featured preview, edit, copy, and open WhatsApp UI component.
 */

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MessageSquare, Copy, Check, ExternalLink, RefreshCw,
  Loader2, ThumbsUp, X, Send, Sparkles
} from 'lucide-react';
import { whatsappApi } from '../../services/api';
import type { Lead, WhatsAppTone, GeneratedWhatsApp } from '../../types';
import WhatsAppToneSelector from './WhatsAppToneSelector';

interface WhatsAppMessageCardProps {
  lead: Lead;
  onClose?: () => void;
  onGenerated?: (result: GeneratedWhatsApp) => void;
}

const WORD_MIN = 80;
const WORD_MAX = 140;

function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export default function WhatsAppMessageCard({ lead, onClose, onGenerated }: WhatsAppMessageCardProps) {
  const queryClient = useQueryClient();
  const [tone, setTone] = useState<WhatsAppTone>('friendly');
  const [customInstructions, setCustomInstructions] = useState('');
  const [result, setResult] = useState<GeneratedWhatsApp | null>(null);
  const [editedMessage, setEditedMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [sentConfirmed, setSentConfirmed] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const phone = lead.whatsapp || lead.phone;
  const wordCount = countWords(editedMessage || result?.message || '');
  const charCount = (editedMessage || result?.message || '').length;
  const wordWarning = wordCount < WORD_MIN || wordCount > WORD_MAX;

  const generateMutation = useMutation({
    mutationFn: () => whatsappApi.generate({ leadId: lead.id, tone, customInstructions }),
    onSuccess: (resp) => {
      const data: GeneratedWhatsApp = resp.data?.data;
      setResult(data);
      setEditedMessage(data.message);
      onGenerated?.(data);
      queryClient.invalidateQueries({ queryKey: ['whatsapp-messages', lead.id] });
    },
  });

  const openMutation = useMutation({
    mutationFn: () => whatsappApi.markOpened(result!.id),
  });

  const copyMutation = useMutation({
    mutationFn: () => whatsappApi.markCopied(result!.id),
  });

  const confirmMutation = useMutation({
    mutationFn: () => whatsappApi.confirmSent(result!.id),
    onSuccess: () => {
      setSentConfirmed(true);
      setShowConfirmDialog(false);
      queryClient.invalidateQueries({ queryKey: ['whatsapp-messages', lead.id] });
    },
  });

  const handleCopy = async () => {
    const text = editedMessage || result?.message || '';
    await navigator.clipboard.writeText(text);
    setCopied(true);
    if (result) copyMutation.mutate();
    setTimeout(() => setCopied(false), 2500);
  };

  const handleOpenWhatsApp = () => {
    if (!result || !phone) return;
    const message = editedMessage || result.message;
    const encoded = encodeURIComponent(message);
    const normalized = phone.replace(/[\s\-().]/g, '').replace(/^\+/, '').replace(/^0/, '');
    const finalPhone = normalized.length === 10 ? '91' + normalized : normalized;
    const url = `https://wa.me/${finalPhone}?text=${encoded}`;
    window.open(url, '_blank');
    openMutation.mutate();
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#25D366] flex items-center justify-center shadow-sm">
            <svg viewBox="0 0 24 24" fill="white" className="w-4 h-4">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
              <path d="M12 0C5.373 0 0 5.373 0 12c0 2.107.546 4.09 1.5 5.822L.057 23.485c-.07.235.017.487.213.618.13.086.28.107.426.066l5.79-1.517A11.93 11.93 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.918 0-3.72-.512-5.27-1.41l-.377-.22-3.907 1.024 1.054-3.797-.247-.387A9.935 9.935 0 012 12c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">WhatsApp Outreach</p>
            <p className="text-xs text-gray-400">
              {lead.doctorName}
              {phone && <span className="ml-1 text-[#25D366]">· {phone}</span>}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            id="wa-card-close"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 transition-colors"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* No phone warning */}
      {!phone && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-700 flex items-center gap-2">
          <MessageSquare size={14} />
          No phone/WhatsApp number on this lead. Add one before generating.
        </div>
      )}

      {/* Tone selector */}
      <WhatsAppToneSelector value={tone} onChange={setTone} />

      {/* Custom instructions */}
      <div className="space-y-1">
        <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
          Custom Instructions <span className="font-normal normal-case text-gray-400">(optional)</span>
        </label>
        <input
          id="wa-custom-instructions"
          type="text"
          placeholder="e.g. Focus on website redesign, mention our portfolio..."
          value={customInstructions}
          onChange={(e) => setCustomInstructions(e.target.value)}
          className="input text-sm"
        />
      </div>

      {/* Generate Button */}
      <button
        id="wa-generate-btn"
        onClick={() => generateMutation.mutate()}
        disabled={generateMutation.isPending || !phone}
        className="btn btn-primary w-full gap-2 relative overflow-hidden"
      >
        {generateMutation.isPending ? (
          <>
            <Loader2 size={15} className="animate-spin" />
            <span>Generating personalized message...</span>
          </>
        ) : result ? (
          <>
            <RefreshCw size={15} />
            <span>Regenerate Message</span>
          </>
        ) : (
          <>
            <Sparkles size={15} />
            <span>Generate WhatsApp Message</span>
          </>
        )}
      </button>

      {/* Error */}
      <AnimatePresence>
        {generateMutation.isError && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
          >
            {(generateMutation.error as Error)?.message || 'Failed to generate. Check OpenAI settings.'}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message Preview */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="space-y-3"
          >
            {/* WhatsApp-style bubble */}
            <div className="rounded-xl overflow-hidden border border-gray-100 shadow-sm">
              {/* Bubble header */}
              <div className="bg-[#075E54] px-3 py-2 flex items-center justify-between">
                <span className="text-xs text-white/80 font-medium">Preview</span>
                <span className="text-xs text-white/50">WhatsApp</span>
              </div>
              {/* Textarea — editable */}
              <div className="bg-[#ECE5DD] p-3">
                <div className="bg-white rounded-lg rounded-tl-none px-3 py-2.5 shadow-sm max-w-[90%]">
                  <textarea
                    ref={textareaRef}
                    id="wa-message-textarea"
                    value={editedMessage}
                    onChange={(e) => setEditedMessage(e.target.value)}
                    rows={8}
                    className="w-full text-sm text-gray-800 resize-none focus:outline-none bg-transparent leading-relaxed"
                    style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                  />
                  <p className="text-right text-[10px] text-gray-400 mt-1">
                    ✓✓
                  </p>
                </div>
              </div>
            </div>

            {/* Stats bar */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-3 text-gray-400">
                <span>{wordCount} words</span>
                <span>{charCount} chars</span>
                {wordWarning && (
                  <span className={`font-medium ${wordCount < WORD_MIN ? 'text-amber-500' : 'text-red-500'}`}>
                    {wordCount < WORD_MIN ? '↑ Too short' : '↓ Too long'}
                  </span>
                )}
                {!wordWarning && (
                  <span className="text-green-500 font-medium">✓ Good length</span>
                )}
              </div>
              <span className="text-gray-300">{WORD_MIN}–{WORD_MAX} words ideal</span>
            </div>

            {/* Action buttons */}
            <div className="grid grid-cols-3 gap-2">
              <button
                id="wa-copy-btn"
                type="button"
                onClick={handleCopy}
                className="btn btn-secondary gap-1.5 text-xs"
              >
                {copied ? <Check size={13} className="text-green-500" /> : <Copy size={13} />}
                {copied ? 'Copied!' : 'Copy'}
              </button>

              <button
                id="wa-open-btn"
                type="button"
                onClick={handleOpenWhatsApp}
                className="col-span-2 btn gap-1.5 text-sm font-semibold text-white"
                style={{ background: '#25D366' }}
              >
                <ExternalLink size={14} />
                Open in WhatsApp
              </button>
            </div>

            {/* Mark as sent */}
            {!sentConfirmed ? (
              <button
                id="wa-confirm-sent-btn"
                type="button"
                onClick={() => setShowConfirmDialog(true)}
                className="w-full text-xs text-gray-400 hover:text-gray-600 transition-colors py-1 flex items-center justify-center gap-1.5"
              >
                <Send size={11} />
                Mark as Manually Sent
              </button>
            ) : (
              <div className="flex items-center justify-center gap-1.5 text-xs text-green-600 font-medium py-1">
                <ThumbsUp size={12} />
                Logged as Sent!
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirm Sent Dialog */}
      <AnimatePresence>
        {showConfirmDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl"
            >
              <div className="w-10 h-10 rounded-xl bg-[#25D366]/10 flex items-center justify-center mb-3">
                <Send size={18} className="text-[#25D366]" />
              </div>
              <h3 className="text-sm font-semibold text-gray-900 mb-1">Confirm Manual Send</h3>
              <p className="text-xs text-gray-500 mb-4">
                Did you press Send in WhatsApp? This will log the outreach in the CRM timeline.
              </p>
              <div className="flex gap-2">
                <button
                  id="wa-cancel-confirm"
                  onClick={() => setShowConfirmDialog(false)}
                  className="btn btn-secondary flex-1 text-sm"
                >
                  Cancel
                </button>
                <button
                  id="wa-confirm-send"
                  onClick={() => confirmMutation.mutate()}
                  disabled={confirmMutation.isPending}
                  className="btn flex-1 text-sm text-white font-semibold"
                  style={{ background: '#25D366' }}
                >
                  {confirmMutation.isPending ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    'Yes, I Sent It'
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

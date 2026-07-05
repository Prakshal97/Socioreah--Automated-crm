/**
 * WhatsApp Tone Selector
 * Segmented pill control for selecting message tone.
 */

import { motion } from 'framer-motion';
import type { WhatsAppTone } from '../../types';

const TONES: { value: WhatsAppTone; label: string; desc: string }[] = [
  { value: 'friendly', label: 'Friendly', desc: 'Warm & conversational' },
  { value: 'professional', label: 'Professional', desc: 'Business-like' },
  { value: 'formal', label: 'Formal', desc: 'Respectful & structured' },
  { value: 'short', label: 'Short', desc: 'Under 80 words' },
];

interface WhatsAppToneSelectorProps {
  value: WhatsAppTone;
  onChange: (tone: WhatsAppTone) => void;
}

export default function WhatsAppToneSelector({ value, onChange }: WhatsAppToneSelectorProps) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Message Tone</p>
      <div className="flex gap-2 flex-wrap">
        {TONES.map((tone) => (
          <button
            key={tone.value}
            id={`wa-tone-${tone.value}`}
            type="button"
            onClick={() => onChange(tone.value)}
            className={`relative px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${
              value === tone.value
                ? 'bg-[#25D366] border-[#25D366] text-white shadow-sm'
                : 'bg-white border-gray-200 text-gray-600 hover:border-[#25D366] hover:text-[#25D366]'
            }`}
          >
            {value === tone.value && (
              <motion.div
                layoutId="tone-pill"
                className="absolute inset-0 rounded-lg bg-[#25D366]"
                style={{ zIndex: -1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
            {tone.label}
          </button>
        ))}
      </div>
    </div>
  );
}

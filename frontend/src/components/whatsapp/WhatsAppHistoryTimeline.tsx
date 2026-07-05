/**
 * WhatsApp History Timeline
 * Shows all past WhatsApp messages for a lead with statuses.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  MessageSquare, ExternalLink, CheckCheck, Clock, ThumbsUp,
  Calendar, Loader2
} from 'lucide-react';
import { whatsappApi } from '../../services/api';
import type { WhatsAppMessage, WhatsAppReplyStatus } from '../../types';
import { formatDistanceToNow, format } from 'date-fns';

interface WhatsAppHistoryTimelineProps {
  leadId: string;
}

const STATUS_CONFIG = {
  GENERATED: { label: 'Generated', color: 'bg-blue-100 text-blue-700', icon: MessageSquare },
  OPENED: { label: 'Opened in WA', color: 'bg-amber-100 text-amber-700', icon: ExternalLink },
  CONFIRMED: { label: 'Sent Confirmed', color: 'bg-green-100 text-green-700', icon: CheckCheck },
  REPLIED: { label: 'Replied', color: 'bg-purple-100 text-purple-700', icon: ThumbsUp },
};

const REPLY_STATUSES: { value: WhatsAppReplyStatus; label: string }[] = [
  { value: 'INTERESTED', label: 'Interested' },
  { value: 'MEETING_BOOKED', label: 'Meeting Booked' },
  { value: 'REPLIED', label: 'Replied' },
  { value: 'NO_REPLY', label: 'No Reply' },
  { value: 'NOT_INTERESTED', label: 'Not Interested' },
];

const REPLY_COLORS: Record<WhatsAppReplyStatus, string> = {
  INTERESTED: 'bg-green-100 text-green-700 border-green-200',
  MEETING_BOOKED: 'bg-blue-100 text-blue-700 border-blue-200',
  REPLIED: 'bg-purple-100 text-purple-700 border-purple-200',
  NO_REPLY: 'bg-gray-100 text-gray-600 border-gray-200',
  NOT_INTERESTED: 'bg-red-50 text-red-600 border-red-100',
};

function WhatsAppMessageItem({ msg }: { msg: WhatsAppMessage }) {
  const queryClient = useQueryClient();
  const status = STATUS_CONFIG[msg.status] || STATUS_CONFIG.GENERATED;
  const StatusIcon = status.icon;

  const replyMutation = useMutation({
    mutationFn: (replyStatus: string) => whatsappApi.setReplyStatus(msg.id, replyStatus),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['whatsapp-messages', msg.leadId] }),
  });

  const handleOpen = () => {
    if (msg.waUrl) {
      window.open(msg.waUrl, '_blank');
      whatsappApi.markOpened(msg.id);
    }
  };

  const displayMessage = msg.editedMessage || msg.generatedMessage;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="border border-gray-100 rounded-xl p-4 space-y-3 bg-white hover:shadow-sm transition-shadow"
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-md bg-[#25D366]/10 flex items-center justify-center flex-shrink-0">
            <StatusIcon size={12} className="text-[#25D366]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-md ${status.color}`}>
                {status.label}
              </span>
              {msg.tone && (
                <span className="text-[10px] text-gray-400 capitalize">{msg.tone}</span>
              )}
            </div>
            <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
              <Clock size={10} />
              {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
              {msg.phoneUsed && <span>· +{msg.phoneUsed}</span>}
            </p>
          </div>
        </div>
        <button
          id={`wa-reopen-${msg.id}`}
          onClick={handleOpen}
          className="flex-shrink-0 flex items-center gap-1 text-[11px] font-medium text-[#25D366] hover:text-[#128C7E] transition-colors"
        >
          <ExternalLink size={11} />
          Open
        </button>
      </div>

      {/* Message preview */}
      <p className="text-xs text-gray-600 leading-relaxed line-clamp-3 bg-gray-50 rounded-lg p-2.5 border border-gray-100">
        {displayMessage}
      </p>

      {/* Timeline dots */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {msg.openedAt && (
          <span className="text-[10px] text-gray-400 flex items-center gap-1">
            <ExternalLink size={9} />
            Opened {format(new Date(msg.openedAt), 'dd MMM, HH:mm')}
          </span>
        )}
        {msg.sentConfirmedAt && (
          <span className="text-[10px] text-gray-400 flex items-center gap-1 ml-2">
            <CheckCheck size={9} />
            Confirmed {format(new Date(msg.sentConfirmedAt), 'dd MMM, HH:mm')}
          </span>
        )}
      </div>

      {/* Reply Status */}
      <div className="space-y-1.5">
        <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wide">Reply Status</p>
        {msg.replyStatus ? (
          <span className={`inline-flex text-[11px] font-medium px-2 py-0.5 rounded-full border ${REPLY_COLORS[msg.replyStatus]}`}>
            {REPLY_STATUSES.find((r) => r.value === msg.replyStatus)?.label || msg.replyStatus}
          </span>
        ) : (
          <div className="flex gap-1.5 flex-wrap">
            {REPLY_STATUSES.map((rs) => (
              <button
                key={rs.value}
                id={`wa-reply-${msg.id}-${rs.value}`}
                onClick={() => replyMutation.mutate(rs.value)}
                disabled={replyMutation.isPending}
                className="text-[10px] px-2 py-0.5 rounded-full border border-gray-200 text-gray-500 hover:border-[#25D366] hover:text-[#25D366] transition-colors"
              >
                {replyMutation.isPending ? <Loader2 size={9} className="animate-spin" /> : rs.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function WhatsAppHistoryTimeline({ leadId }: WhatsAppHistoryTimelineProps) {
  const { data, isLoading } = useQuery({
    queryKey: ['whatsapp-messages', leadId],
    queryFn: () => whatsappApi.getByLead(leadId),
    enabled: !!leadId,
  });

  const messages: WhatsAppMessage[] = data?.data?.data || [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8 text-gray-400">
        <Loader2 size={18} className="animate-spin mr-2" />
        <span className="text-sm">Loading history...</span>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <div className="w-12 h-12 rounded-xl bg-[#25D366]/10 flex items-center justify-center mb-3">
          <MessageSquare size={20} className="text-[#25D366]" />
        </div>
        <p className="text-sm font-medium text-gray-600">No WhatsApp messages yet</p>
        <p className="text-xs text-gray-400 mt-1">Generate a message above to get started</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
          {messages.length} message{messages.length !== 1 ? 's' : ''}
        </p>
        <div className="flex items-center gap-1 text-xs text-[#25D366]">
          <Calendar size={11} />
          WhatsApp History
        </div>
      </div>
      {messages.map((msg) => (
        <WhatsAppMessageItem key={msg.id} msg={msg} />
      ))}
    </div>
  );
}

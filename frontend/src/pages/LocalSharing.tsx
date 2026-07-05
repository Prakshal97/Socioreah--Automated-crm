/**
 * Local Sharing Page
 * Settings → Development → Local Sharing
 *
 * Displays tunnel URLs, system health, and copy/open buttons.
 * Polls /api/system/status every 30 seconds.
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  Globe, Copy, Check, ExternalLink, RefreshCw, Wifi, WifiOff,
  Database, Server, Cpu, Clock, Layers, AlertTriangle,
  Info, ChevronRight, Terminal, Zap
} from 'lucide-react';
import { systemApi, API_BASE_URL } from '../services/api';

// ─── Types ─────────────────────────────────────────────────────────────────────
interface SystemStatus {
  status: 'online' | 'degraded' | 'offline';
  version: string;
  serverTime: string;
  database: boolean;
  redis: boolean;
  queue: boolean;
  uptime: number;
  environment: string;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function isTunnelUrl(url: string): boolean {
  return url.includes('trycloudflare.com') || url.includes('cloudflare.com');
}

// ─── URL Row Component ──────────────────────────────────────────────────────────

function UrlRow({
  label,
  url,
  id,
}: {
  label: string;
  url: string;
  id: string;
}) {
  const [copied, setCopied] = useState(false);
  const isTunnel = isTunnelUrl(url);
  const isPlaceholder = url.includes('REPLACE_WITH') || url === 'http://localhost:5173' || url === 'http://localhost:5000';

  const handleCopy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{label}</p>
        {isTunnel && (
          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F6821F]/10 text-[#F6821F] border border-[#F6821F]/20">
            Cloudflare Tunnel
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <div className={`flex-1 flex items-center gap-2 px-3 py-2.5 rounded-xl border ${
          isTunnel
            ? 'bg-gradient-to-r from-[#F6821F]/5 to-[#003682]/5 border-[#F6821F]/20'
            : 'bg-gray-50 border-gray-200'
        }`}>
          <Globe size={13} className={isTunnel ? 'text-[#F6821F]' : 'text-gray-400'} />
          <code className={`text-xs font-mono flex-1 truncate ${isPlaceholder ? 'text-gray-400 italic' : 'text-gray-800'}`}>
            {url}
          </code>
        </div>
        <button
          id={`sharing-copy-${id}`}
          onClick={handleCopy}
          disabled={isPlaceholder}
          className="flex-shrink-0 p-2 rounded-xl border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          title="Copy URL"
        >
          {copied
            ? <Check size={14} className="text-green-500" />
            : <Copy size={14} className="text-gray-500" />
          }
        </button>
        <a
          id={`sharing-open-${id}`}
          href={isPlaceholder ? undefined : url}
          target="_blank"
          rel="noreferrer"
          aria-disabled={isPlaceholder}
          className={`flex-shrink-0 p-2 rounded-xl border transition-colors ${
            isPlaceholder
              ? 'border-gray-200 opacity-30 cursor-not-allowed pointer-events-none'
              : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600'
          }`}
          title="Open in browser"
        >
          <ExternalLink size={14} className="text-gray-500" />
        </a>
      </div>
    </div>
  );
}

// ─── Service Status Badge ───────────────────────────────────────────────────────

function ServiceBadge({
  label,
  ok,
  icon: Icon,
}: {
  label: string;
  ok: boolean | undefined;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}) {
  return (
    <div className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border transition-all ${
      ok === undefined
        ? 'bg-gray-50 border-gray-100 opacity-60'
        : ok
        ? 'bg-green-50 border-green-100'
        : 'bg-red-50 border-red-100'
    }`}>
      <Icon size={14} className={ok === undefined ? 'text-gray-400' : ok ? 'text-green-500' : 'text-red-400'} />
      <span className="text-xs font-medium text-gray-700">{label}</span>
      <div className="ml-auto">
        {ok === undefined ? (
          <div className="w-2 h-2 rounded-full bg-gray-300" />
        ) : ok ? (
          <div className="w-2 h-2 rounded-full bg-green-400 shadow-sm shadow-green-300 animate-pulse" />
        ) : (
          <div className="w-2 h-2 rounded-full bg-red-400" />
        )}
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function LocalSharing() {
  const frontendUrl = window.location.origin;
  const backendUrl = API_BASE_URL;
  const [lastPolled, setLastPolled] = useState<Date | null>(null);

  const { data, isLoading, refetch, isError } = useQuery({
    queryKey: ['system-status'],
    queryFn: async () => {
      const res = await systemApi.getStatus();
      setLastPolled(new Date());
      return res.data?.data as SystemStatus;
    },
    refetchInterval: 30_000, // Poll every 30 seconds
    retry: 2,
  });

  const status = data;
  const isOnline = !isError && status?.status !== undefined;
  const isTunnelActive = isTunnelUrl(frontendUrl) || isTunnelUrl(backendUrl);

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-gray-400 mb-2">
          <span>Settings</span>
          <ChevronRight size={12} />
          <span>Development</span>
          <ChevronRight size={12} />
          <span className="text-gray-700 font-medium">Local Sharing</span>
        </div>
        <h1 className="text-xl font-bold text-gray-900">Local Sharing</h1>
        <p className="text-sm text-gray-400 mt-1">
          Share your local SocioReach instance with teammates using Cloudflare Tunnel.
          No deployment required.
        </p>
      </div>

      {/* Status Banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-2xl p-4 border flex items-center gap-3 ${
          isError
            ? 'bg-red-50 border-red-200'
            : isOnline
            ? isTunnelActive
              ? 'bg-gradient-to-r from-[#F6821F]/10 to-[#003682]/10 border-[#F6821F]/30'
              : 'bg-green-50 border-green-200'
            : 'bg-gray-50 border-gray-200'
        }`}
      >
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
          isError ? 'bg-red-100' : isOnline ? 'bg-green-100' : 'bg-gray-100'
        }`}>
          {isError ? <WifiOff size={18} className="text-red-500" /> :
           isOnline ? <Wifi size={18} className="text-green-500" /> :
           <RefreshCw size={18} className="text-gray-400 animate-spin" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900">
            {isError ? 'Backend Unreachable' :
             isOnline ? isTunnelActive ? '🌐 Tunnel Active — Shared Mode' : '🟢 Local Server Running' :
             'Connecting...'}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">
            {isError
              ? 'Cannot reach the backend API. Is it running?'
              : status?.uptime !== undefined
              ? `Uptime: ${formatUptime(status.uptime)} · v${status.version}`
              : 'Checking backend status...'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {lastPolled && (
            <span className="text-[10px] text-gray-400 flex items-center gap-1">
              <Clock size={9} />
              {lastPolled.toLocaleTimeString()}
            </span>
          )}
          <button
            id="sharing-refresh-btn"
            onClick={() => refetch()}
            disabled={isLoading}
            className="p-1.5 rounded-lg hover:bg-white/60 text-gray-400 hover:text-gray-700 transition-colors"
            title="Refresh now"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </motion.div>

      {/* URL Cards */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="card p-5 space-y-4"
      >
        <div className="flex items-center gap-2 mb-1">
          <Globe size={15} className="text-gray-400" />
          <h2 className="text-sm font-semibold text-gray-900">Access URLs</h2>
        </div>

        <UrlRow label="Frontend URL (share this)" url={frontendUrl} id="frontend" />
        <div className="border-t border-gray-50" />
        <UrlRow label="Backend API URL" url={backendUrl} id="backend" />

        {!isTunnelActive && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-100 flex items-start gap-2.5">
            <AlertTriangle size={14} className="text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-amber-800">Tunnel not active</p>
              <p className="text-xs text-amber-600 mt-0.5">
                These are local URLs. Run <code className="font-mono bg-amber-100 px-1 rounded">npm run tunnel:frontend</code> and{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">npm run tunnel:backend</code> to get public URLs.
              </p>
            </div>
          </div>
        )}
      </motion.div>

      {/* Service Health */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Server size={15} className="text-gray-400" />
          <h2 className="text-sm font-semibold text-gray-900">Service Status</h2>
          {status?.environment && (
            <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 font-medium capitalize">
              {status.environment}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <ServiceBadge label="Backend API" ok={isOnline} icon={Server} />
          <ServiceBadge label="Database (MySQL)" ok={status?.database} icon={Database} />
          <ServiceBadge label="Redis" ok={status?.redis} icon={Layers} />
          <ServiceBadge label="BullMQ Queue" ok={status?.queue} icon={Zap} />
        </div>

        {status?.serverTime && (
          <p className="text-[11px] text-gray-400 flex items-center gap-1.5">
            <Clock size={10} />
            Server time: {new Date(status.serverTime).toLocaleString()}
          </p>
        )}
      </motion.div>

      {/* Quick Start Guide */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="card p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Terminal size={15} className="text-gray-400" />
          <h2 className="text-sm font-semibold text-gray-900">Quick Start</h2>
        </div>

        <ol className="space-y-3">
          {[
            {
              n: '1',
              title: 'Install Cloudflared (one-time)',
              cmd: 'winget install cloudflare.cloudflared',
              note: 'Windows · Use brew install cloudflared on macOS',
            },
            {
              n: '2',
              title: 'Start backend tunnel',
              cmd: 'cd backend && npm run tunnel:backend',
              note: 'Copy the https://xxx.trycloudflare.com URL shown',
            },
            {
              n: '3',
              title: 'Set backend URL in frontend .env',
              cmd: 'VITE_API_URL=https://xxx.trycloudflare.com',
              note: 'Edit frontend/.env.development then restart npm run dev',
            },
            {
              n: '4',
              title: 'Start frontend tunnel',
              cmd: 'npm run tunnel:frontend',
              note: 'Share this URL with your teammates',
            },
          ].map((step) => (
            <li key={step.n} className="flex gap-3">
              <div className="w-5 h-5 rounded-full bg-gray-900 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                {step.n}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-gray-800">{step.title}</p>
                <code className="block text-xs font-mono text-gray-600 bg-gray-50 border border-gray-100 rounded-lg px-3 py-1.5 mt-1 truncate">
                  {step.cmd}
                </code>
                <p className="text-[11px] text-gray-400 mt-1">{step.note}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="pt-2 border-t border-gray-50">
          <p className="text-xs font-semibold text-gray-700 mb-1.5">Or run everything at once:</p>
          <code className="block text-xs font-mono text-[#F6821F] bg-[#F6821F]/5 border border-[#F6821F]/20 rounded-lg px-3 py-2">
            cd frontend && npm run share
          </code>
          <p className="text-[11px] text-gray-400 mt-1.5">
            Starts frontend, backend, and both tunnels simultaneously. Watch the terminal output for tunnel URLs.
          </p>
        </div>
      </motion.div>

      {/* Limitations */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="p-4 rounded-xl bg-blue-50 border border-blue-100 space-y-2"
      >
        <div className="flex items-center gap-2">
          <Info size={14} className="text-blue-500" />
          <p className="text-xs font-semibold text-blue-800">Limitations</p>
        </div>
        <ul className="space-y-1">
          {[
            'Your computer must stay ON and connected to the internet',
            'Tunnel URLs change every time you restart — update VITE_API_URL again',
            'Free Cloudflare Tunnel has no bandwidth limits but may show a warning page',
            'This is for development only — not a production deployment',
          ].map((note) => (
            <li key={note} className="text-[11px] text-blue-700 flex items-start gap-1.5">
              <span className="mt-0.5 text-blue-400">·</span>
              {note}
            </li>
          ))}
        </ul>
      </motion.div>
    </div>
  );
}

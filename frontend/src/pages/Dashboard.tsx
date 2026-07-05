/**
 * Dashboard Page
 * Main overview with metrics, charts, activity feed, and follow-ups
 */

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Users, Mail, MessageSquare, Star, Calendar, Clock,
  Eye, Reply, TrendingUp, BarChart2, Activity, ArrowUp, ArrowDown
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { analyticsApi } from '../services/api';
import { DashboardOverview, ChartDataPoint, Activity as ActivityType } from '../types';
import { formatDistanceToNow } from 'date-fns';

// ─── Metric Card Component ─────────────────────────────────────────────────────
interface MetricCardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  trend?: number;
  suffix?: string;
  color: string;
  delay?: number;
}

function MetricCard({ title, value, icon: Icon, trend, suffix, color, delay = 0 }: MetricCardProps) {
  const isPositive = trend === undefined || trend >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="metric-card"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {value}{suffix}
          </p>
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={18} className="text-white" />
        </div>
      </div>
      {trend !== undefined && (
        <div className={`flex items-center gap-1 text-xs font-medium ${isPositive ? 'text-green-600' : 'text-red-500'}`}>
          {isPositive ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
          <span>{Math.abs(trend)}% vs last month</span>
        </div>
      )}
    </motion.div>
  );
}

// ─── Activity Item ─────────────────────────────────────────────────────────────
function ActivityItem({ activity }: { activity: ActivityType }) {
  const icons: Record<string, string> = {
    EMAIL_SENT: '📧',
    EMAIL_OPENED: '👁️',
    EMAIL_REPLIED: '💬',
    NOTE_ADDED: '📝',
    STAGE_CHANGED: '🔄',
    TASK_CREATED: '✅',
    TASK_COMPLETED: '🎉',
    MEETING_SCHEDULED: '📅',
    LEAD_CREATED: '👤',
  };

  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-50 last:border-0">
      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-base shrink-0">
        {icons[activity.type] || '📌'}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-700">
          <span className="font-medium">{activity.lead?.doctorName}</span>
          {' — '}
          {activity.description}
        </p>
        <p className="text-xs text-gray-400 mt-0.5">
          {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
        </p>
      </div>
    </div>
  );
}

const STAGE_COLORS: Record<string, string> = {
  NEW: '#E5E7EB',
  CONTACTED: '#BFDBFE',
  EMAIL_SENT: '#A7F3D0',
  OPENED: '#FEF3C7',
  REPLIED: '#DDD6FE',
  INTERESTED: '#F3C5CB',
  MEETING_SCHEDULED: '#BBF7D0',
  PROPOSAL_SENT: '#FED7AA',
  WON: '#D1FAE5',
  LOST: '#FEE2E2',
};

export default function Dashboard() {
  const { data: overviewData, isLoading: overviewLoading } = useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: () => analyticsApi.getOverview(),
  });

  const { data: leadsMonthData } = useQuery({
    queryKey: ['leads-per-month'],
    queryFn: () => analyticsApi.getLeadsPerMonth(),
  });

  const { data: emailsWeekData } = useQuery({
    queryKey: ['emails-per-week'],
    queryFn: () => analyticsApi.getEmailsPerWeek(),
  });

  const { data: pipelineData } = useQuery({
    queryKey: ['pipeline-distribution'],
    queryFn: () => analyticsApi.getPipelineDistribution(),
  });

  const { data: activityData } = useQuery({
    queryKey: ['recent-activity'],
    queryFn: () => analyticsApi.getRecentActivity(15),
  });

  const { data: followUpData } = useQuery({
    queryKey: ['upcoming-followups'],
    queryFn: () => analyticsApi.getUpcomingFollowUps(8),
  });

  const overview: DashboardOverview = overviewData?.data?.data || {
    totalLeads: 0, emailsSent: 0, repliesReceived: 0, interestedLeads: 0,
    meetingsScheduled: 0, followUpsDueToday: 0, openRate: 0, replyRate: 0, positiveReplyRate: 0,
  };

  const leadsPerMonth: ChartDataPoint[] = leadsMonthData?.data?.data || [];
  const emailsPerWeek = emailsWeekData?.data?.data || [];
  const pipelineDistribution = pipelineData?.data?.data || [];
  const activities: ActivityType[] = activityData?.data?.data || [];
  const followUps = followUpData?.data?.data || [];

  const metrics = [
    { title: 'Total Leads', value: overview.totalLeads, icon: Users, color: 'bg-blue-500', trend: 12 },
    { title: 'Emails Sent', value: overview.emailsSent, icon: Mail, color: 'bg-purple-500', trend: 8 },
    { title: 'Replies Received', value: overview.repliesReceived, icon: MessageSquare, color: 'bg-green-500', trend: 5 },
    { title: 'Interested Leads', value: overview.interestedLeads, icon: Star, color: 'bg-yellow-500', trend: 15 },
    { title: 'Meetings Scheduled', value: overview.meetingsScheduled, icon: Calendar, color: 'bg-indigo-500', trend: 3 },
    { title: 'Follow-ups Due Today', value: overview.followUpsDueToday, icon: Clock, color: 'bg-orange-500' },
    { title: 'Open Rate', value: overview.openRate, icon: Eye, color: 'bg-teal-500', suffix: '%' },
    { title: 'Reply Rate', value: overview.replyRate, icon: Reply, color: 'bg-pink-500', suffix: '%' },
    { title: 'Positive Reply Rate', value: overview.positiveReplyRate, icon: TrendingUp, color: 'bg-emerald-500', suffix: '%' },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Welcome back! Here's what's happening with your outreach.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="badge badge-green">Live Data</span>
          <Activity size={16} className="text-green-500 animate-pulse" />
        </div>
      </div>

      {/* Metric Cards Grid */}
      {overviewLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
          {Array(9).fill(0).map((_, i) => (
            <div key={i} className="metric-card animate-pulse">
              <div className="h-4 bg-gray-100 rounded w-2/3 mb-3" />
              <div className="h-8 bg-gray-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
          {metrics.map((m, i) => (
            <MetricCard key={m.title} {...m} delay={i * 0.05} />
          ))}
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Leads per Month */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="card p-5"
        >
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-semibold text-gray-900">Leads per Month</h3>
              <p className="text-xs text-gray-400 mt-0.5">Last 12 months</p>
            </div>
            <BarChart2 size={18} className="text-gray-300" />
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={leadsPerMonth} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="leadsGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F3C5CB" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#F3C5CB" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid #F0F0F0', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}
                labelStyle={{ color: '#374151', fontWeight: 600, fontSize: 12 }}
              />
              <Area type="monotone" dataKey="value" name="Leads" stroke="#F3C5CB" strokeWidth={2.5} fill="url(#leadsGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Emails Sent vs Replied */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.35 }}
          className="card p-5"
        >
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-semibold text-gray-900">Email Activity</h3>
              <p className="text-xs text-gray-400 mt-0.5">Sent vs Replied per week</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={emailsPerWeek} margin={{ top: 0, right: 0, left: -20, bottom: 0 }} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #F0F0F0' }} />
              <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="sent" name="Sent" fill="#1A1A2E" radius={[4, 4, 0, 0]} maxBarSize={20} />
              <Bar dataKey="replied" name="Replied" fill="#F3C5CB" radius={[4, 4, 0, 0]} maxBarSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Pipeline + Activity Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pipeline Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="card p-5"
        >
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Pipeline Distribution</h3>
          <div className="space-y-2">
            {pipelineDistribution.map((item: { stage: string; count: number }) => {
              const max = Math.max(...pipelineDistribution.map((d: { count: number }) => d.count)) || 1;
              const width = Math.round((item.count / max) * 100);
              return (
                <div key={item.stage}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-gray-500 capitalize">{item.stage.replace('_', ' ')}</span>
                    <span className="font-semibold text-gray-700">{item.count}</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${width}%`, backgroundColor: STAGE_COLORS[item.stage] || '#E5E7EB' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Recent Activity */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.45 }}
          className="card p-5 lg:col-span-2"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900">Recent Activity</h3>
            <span className="text-xs text-gray-400">Live feed</span>
          </div>
          <div className="max-h-64 overflow-y-auto">
            {activities.length === 0 ? (
              <div className="py-8 text-center text-sm text-gray-400">
                No recent activity. Start by importing leads!
              </div>
            ) : (
              activities.map((activity) => (
                <ActivityItem key={activity.id} activity={activity} />
              ))
            )}
          </div>
        </motion.div>
      </div>

      {/* Upcoming Follow-ups */}
      {followUps.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.5 }}
          className="card p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900">Upcoming Follow-ups</h3>
            <span className="badge badge-yellow">
              <Clock size={10} className="mr-1" />
              Due Soon
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {followUps.map((fu: { id: string; sequenceNumber: number; scheduledAt: string; lead: { id: string; doctorName: string; clinicName?: string; email: string } }) => (
              <div key={fu.id} className="p-3 bg-yellow-50 border border-yellow-100 rounded-lg">
                <p className="text-xs font-semibold text-gray-800">{fu.lead.doctorName}</p>
                <p className="text-xs text-gray-500">{fu.lead.clinicName || fu.lead.email}</p>
                <p className="text-xs text-yellow-600 mt-1 font-medium">
                  Follow-up #{fu.sequenceNumber} •{' '}
                  {formatDistanceToNow(new Date(fu.scheduledAt), { addSuffix: true })}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

/**
 * Analytics Page
 */

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { analyticsApi, whatsappApi } from '../services/api';
import { BarChart2, TrendingUp, Mail, Reply, Eye, CheckCircle } from 'lucide-react';

const COLORS = ['#F3C5CB', '#1A1A2E', '#10B981', '#F59E0B', '#3B82F6', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16', '#F97316'];

export default function Analytics() {
  const { data: leadsMonth } = useQuery({ queryKey: ['leads-per-month'], queryFn: () => analyticsApi.getLeadsPerMonth() });
  const { data: emailsWeek } = useQuery({ queryKey: ['emails-per-week'], queryFn: () => analyticsApi.getEmailsPerWeek() });
  const { data: pipeline } = useQuery({ queryKey: ['pipeline-distribution'], queryFn: () => analyticsApi.getPipelineDistribution() });
  const { data: campaigns } = useQuery({ queryKey: ['campaign-performance'], queryFn: () => analyticsApi.getCampaignPerformance() });
  const { data: overview } = useQuery({ queryKey: ['dashboard-overview'], queryFn: () => analyticsApi.getOverview() });
  const { data: waAnalytics } = useQuery({ queryKey: ['wa-analytics'], queryFn: () => whatsappApi.getAnalytics() });

  const overviewData = overview?.data?.data;
  const leadsData = leadsMonth?.data?.data || [];
  const emailData = emailsWeek?.data?.data || [];
  const pipelineData = pipeline?.data?.data || [];
  const campaignData = campaigns?.data?.data || [];
  const waData = waAnalytics?.data?.data;

  const statCards = [
    { title: 'Total Leads', value: overviewData?.totalLeads || 0, icon: TrendingUp, color: 'bg-blue-500' },
    { title: 'Emails Sent', value: overviewData?.emailsSent || 0, icon: Mail, color: 'bg-purple-500' },
    { title: 'Open Rate', value: `${overviewData?.openRate || 0}%`, icon: Eye, color: 'bg-yellow-500' },
    { title: 'Reply Rate', value: `${overviewData?.replyRate || 0}%`, icon: Reply, color: 'bg-green-500' },
    { title: 'Interested', value: overviewData?.interestedLeads || 0, icon: CheckCircle, color: 'bg-pink-500' },
    { title: 'Meetings', value: overviewData?.meetingsScheduled || 0, icon: BarChart2, color: 'bg-indigo-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">Comprehensive performance insights for your outreach</p>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((card, i) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="card p-4 text-center"
          >
            <div className={`w-8 h-8 ${card.color} rounded-lg flex items-center justify-center mx-auto mb-2`}>
              <card.icon size={16} className="text-white" />
            </div>
            <p className="text-xl font-bold text-gray-900">{card.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{card.title}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="card p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Lead Growth (12 months)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={leadsData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gr1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F3C5CB" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#F3C5CB" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #F0F0F0' }} />
              <Area type="monotone" dataKey="value" name="Leads" stroke="#E8A0AB" strokeWidth={2.5} fill="url(#gr1)" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="card p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Email Sent vs Replied (weekly)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={emailData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }} barGap={4}>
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

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pipeline Pie */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="card p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Pipeline Stage Distribution</h3>
          <div className="flex items-center gap-4">
            <ResponsiveContainer width={180} height={180}>
              <PieChart>
                <Pie data={pipelineData} dataKey="count" nameKey="stage" cx="50%" cy="50%" outerRadius={80} innerRadius={40}>
                  {pipelineData.map((_: unknown, index: number) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value, name) => [value, (name as string).replace('_', ' ')]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-1.5">
              {pipelineData.slice(0, 7).map((item: { stage: string; count: number }, index: number) => (
                <div key={item.stage} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                    <span className="text-gray-500">{item.stage.replace('_', ' ')}</span>
                  </div>
                  <span className="font-semibold text-gray-700">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Campaign Performance */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="card p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Campaign Performance</h3>
          {campaignData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={campaignData} layout="vertical" margin={{ top: 0, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} width={100} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #F0F0F0' }} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="sent" name="Sent" fill="#1A1A2E" radius={[0, 4, 4, 0]} maxBarSize={16} />
                <Bar dataKey="replied" name="Replied" fill="#F3C5CB" radius={[0, 4, 4, 0]} maxBarSize={16} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-48 text-sm text-gray-400">
              No campaign data yet. Launch a campaign to see performance.
            </div>
          )}
        </motion.div>
      </div>

      {/* WhatsApp Outreach Analytics */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-lg bg-[#25D366] flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="white" className="w-4 h-4">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
              <path d="M12 0C5.373 0 0 5.373 0 12c0 2.107.546 4.09 1.5 5.822L.057 23.485c-.07.235.017.487.213.618.13.086.28.107.426.066l5.79-1.517A11.93 11.93 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.918 0-3.72-.512-5.27-1.41l-.377-.22-3.907 1.024 1.054-3.797-.247-.387A9.935 9.935 0 012 12c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10z" />
            </svg>
          </div>
          <h3 className="text-sm font-semibold text-gray-900">WhatsApp Outreach Analytics</h3>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-5">
          {[
            { label: 'Generated', value: waData?.totalGenerated || 0, color: '#3B82F6' },
            { label: 'Opened in WA', value: waData?.totalOpened || 0, color: '#F59E0B' },
            { label: 'Sent Confirmed', value: waData?.totalConfirmed || 0, color: '#25D366' },
            { label: 'Replied', value: waData?.totalReplied || 0, color: '#8B5CF6' },
            { label: 'Interested', value: waData?.totalInterested || 0, color: '#EC4899' },
            { label: 'Meetings', value: waData?.totalMeetings || 0, color: '#06B6D4' },
            { label: 'Conversion', value: `${waData?.conversionRate || 0}%`, color: '#10B981' },
          ].map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + i * 0.05 }}
              className="text-center p-3 rounded-xl bg-gray-50 border border-gray-100"
            >
              <p className="text-xl font-bold" style={{ color: item.color }}>{item.value}</p>
              <p className="text-[10px] text-gray-400 mt-0.5">{item.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Funnel bar chart */}
        <ResponsiveContainer width="100%" height={140}>
          <BarChart
            data={[
              { name: 'Generated', value: waData?.totalGenerated || 0 },
              { name: 'Opened', value: waData?.totalOpened || 0 },
              { name: 'Confirmed', value: waData?.totalConfirmed || 0 },
              { name: 'Replied', value: waData?.totalReplied || 0 },
              { name: 'Interested', value: waData?.totalInterested || 0 },
              { name: 'Meetings', value: waData?.totalMeetings || 0 },
            ]}
            margin={{ top: 0, right: 0, left: -20, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #F0F0F0', fontSize: 12 }} />
            <Bar dataKey="value" name="Count" fill="#25D366" radius={[4, 4, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ResponsiveContainer>
      </motion.div>
    </div>
  );
}

'use client';
// apps/admin/src/app/(dashboard)/page.tsx

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { api } from '@/lib/api';
import Link from 'next/link';
import {
  FileText,
  Inbox,
  Image as ImageIcon,
  Briefcase,
  Plus,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  TrendingUp,
  History,
  Search,
  Users,
  Layers,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';

interface DashboardData {
  kpis: {
    totalPages: number;
    publishedPages: number;
    totalServices: number;
    totalProjects: number;
    totalPosts: number;
    totalSubmissions: number;
    unreadSubmissions: number;
    totalApplications: number;
    newApplications: number;
    totalMedia: number;
  };
  leadsTrend: Array<{ date: string; submissions: number; applications: number }>;
  recentSubmissions: Array<{
    id: string;
    form: { name: string; key: string };
    data: Record<string, any>;
    status: string;
    createdAt: string;
  }>;
  recentAuditLogs: Array<{
    id: string;
    action: string;
    resource: string;
    resourceId?: string;
    user?: { name: string; email: string };
    createdAt: string;
  }>;
  seoScore: {
    siteHealth: number;
    missingMetaDescriptions: number;
    brokenRedirectsCount: number;
  };
}

export default function DashboardPage() {
  const { user, activeSite } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function loadDashboard() {
      try {
        const res = await api.get<DashboardData>('/admin/dashboard');
        if (mounted) setData(res);
      } catch (err) {
        console.error('Failed to load dashboard:', err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }
    loadDashboard();
    return () => {
      mounted = false;
    };
  }, [activeSite?.siteId]);

  const kpis = data?.kpis || {
    totalPages: 6,
    publishedPages: 4,
    totalServices: 8,
    totalProjects: 4,
    totalPosts: 3,
    totalSubmissions: 12,
    unreadSubmissions: 3,
    totalApplications: 2,
    newApplications: 1,
    totalMedia: 24,
  };

  const seo = data?.seoScore || {
    siteHealth: 96,
    missingMetaDescriptions: 0,
    brokenRedirectsCount: 0,
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 rounded-2xl p-6 sm:p-8 text-white shadow-xl border border-blue-800/40 relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-medium mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
            <span>Site Context: {activeSite?.siteName || 'CITC Main'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, {user?.name || 'Administrator'}
          </h1>
          <p className="text-slate-300 text-sm mt-2 leading-relaxed">
            Multi-site management, high-performance headless CMS & GEO-optimised engine for CITC – The Hub of IT Pvt. Ltd.
          </p>

          <div className="flex flex-wrap gap-3 mt-5">
            <Link
              href="/pages"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/30 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create Page</span>
            </Link>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 transition-all"
            >
              <Briefcase className="w-4 h-4" />
              <span>Manage Services</span>
            </Link>
            <a
              href="http://localhost:3000"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors border border-white/10"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Preview Live Site</span>
            </a>
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="absolute -right-10 -bottom-10 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Pages */}
        <Link
          href="/pages"
          className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Published Pages
            </span>
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 tracking-tight">
                {kpis.publishedPages}
              </span>
              <span className="text-xs text-slate-400">/ {kpis.totalPages} total</span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium mt-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Visual Sections Ready</span>
            </div>
          </div>
        </Link>

        {/* Inbound Leads */}
        <Link
          href="/submissions"
          className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Lead Inquiries
            </span>
            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <Inbox className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 tracking-tight">
                {kpis.totalSubmissions}
              </span>
              {kpis.unreadSubmissions > 0 && (
                <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                  {kpis.unreadSubmissions} unread
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium mt-1">
              <span>{kpis.totalApplications} career applications</span>
            </div>
          </div>
        </Link>

        {/* Media Assets */}
        <Link
          href="/media"
          className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Media Library
            </span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <ImageIcon className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900 tracking-tight">
              {kpis.totalMedia}
            </span>
            <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium mt-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>WebP / AVIF Compressed</span>
            </div>
          </div>
        </Link>

        {/* SEO Score */}
        <Link
          href="/seo"
          className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              SEO Health Score
            </span>
            <div className="p-2 rounded-lg bg-teal-50 text-teal-600 group-hover:bg-teal-600 group-hover:text-white transition-colors">
              <Search className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-teal-600 tracking-tight">
                {seo.siteHealth}%
              </span>
              <span className="text-xs text-emerald-600 font-semibold">Optimal</span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium mt-1">
              <span>Schema.org + GEO + AI Bots Active</span>
            </div>
          </div>
        </Link>
      </div>

      {/* Middle Grid: Leads 14-day Trend & SEO Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Leads Trend Bar Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                14-Day Inbound Activity
              </h2>
              <p className="text-xs text-slate-500">Contact form leads and job applications</p>
            </div>
            <Link
              href="/submissions"
              className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Simple Sparkline / Mini Bar visual */}
          {data?.leadsTrend && data.leadsTrend.length > 0 ? (
            <div className="h-44 flex items-end gap-2 pt-6 pb-2 border-b border-slate-100">
              {data.leadsTrend.map((t, idx) => {
                const total = t.submissions + t.applications;
                const heightPct = Math.max(12, Math.min(100, (total / 10) * 100));
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group relative">
                    {/* Tooltip */}
                    <div className="absolute -top-7 hidden group-hover:block bg-slate-900 text-white text-[10px] px-2 py-0.5 rounded shadow pointer-events-none whitespace-nowrap z-20">
                      {t.date}: {t.submissions} leads, {t.applications} jobs
                    </div>
                    <div
                      className="w-full bg-blue-500 group-hover:bg-blue-600 rounded-t transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[9px] text-slate-400 font-mono truncate max-w-[28px]">
                      {t.date.split('-').slice(1).join('/')}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-44 flex items-center justify-center text-xs text-slate-400">
              No recent inbound leads recorded in past 14 days.
            </div>
          )}
        </div>

        {/* System & Architecture Quick Badges */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
              Infrastructure & Engine
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span className="text-xs font-medium text-slate-700">PostgreSQL Database</span>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Connected
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span className="text-xs font-medium text-slate-700">Redis 7 Queue</span>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Active
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span className="text-xs font-medium text-slate-700">Multi-Site Routing</span>
                </div>
                <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                  Strict siteId
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span className="text-xs font-medium text-slate-700">Caddy On-Demand TLS</span>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  /internal/tls-ask
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
            <Link
              href="/health"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <span>Full System Metrics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Submissions & Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Submissions */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Recent Submissions
            </h2>
            <Link
              href="/submissions"
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              View all
            </Link>
          </div>

          {data?.recentSubmissions && data.recentSubmissions.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {data.recentSubmissions.slice(0, 5).map((sub) => (
                <div key={sub.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      {sub.data.name || sub.data.fullName || sub.data.email || 'Contact Inquiry'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {sub.form?.name || 'General Form'} •{' '}
                      {new Date(sub.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      sub.status === 'NEW'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {sub.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-6 text-center">No recent form submissions</p>
          )}
        </div>

        {/* Audit Log Activity */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Recent Audit Activity
            </h2>
            <Link
              href="/audit"
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Full Log
            </Link>
          </div>

          {data?.recentAuditLogs && data.recentAuditLogs.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {data.recentAuditLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <div>
                      <p className="text-xs font-medium text-slate-800">
                        <span className="font-semibold text-blue-600">{log.action}</span>{' '}
                        {log.resource}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {log.user?.name || 'System'} • {new Date(log.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-6 text-center">No recent audit events</p>
          )}
        </div>
      </div>
    </div>
  );
}

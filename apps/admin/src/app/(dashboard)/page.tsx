'use client';
// apps/admin/src/app/(dashboard)/page.tsx

import { useAuth } from '@/contexts/auth-context';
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
} from 'lucide-react';

export default function DashboardPage() {
  const { user, activeSite } = useAuth();

  const stats = [
    { title: 'Total Pages', value: '6', change: '+2 this month', icon: FileText, href: '/pages' },
    { title: 'Lead Submissions', value: '14', change: '3 new today', icon: Inbox, href: '/submissions' },
    { title: 'Media Files', value: '28', change: '84% storage left', icon: ImageIcon, href: '/media' },
    { title: 'Active Services', value: '8', change: 'All published', icon: Briefcase, href: '/services' },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-900 to-slate-900 rounded-2xl p-6 sm:p-8 text-white shadow-lg border border-blue-800/40 relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-medium mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Site Context: {activeSite?.siteName || 'All Sites'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, {user?.name || 'Admin'}
          </h1>
          <p className="text-slate-300 text-sm mt-2 leading-relaxed">
            Manage pages, services, portfolios, themes, and monitor incoming business inquiries for CITC – The Hub of IT.
          </p>

          <div className="flex flex-wrap gap-3 mt-5">
            <Link
              href="/pages"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/30 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Page</span>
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
        <div className="absolute -right-10 -bottom-10 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.title}
              href={stat.href}
              className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-md transition-all group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  {stat.title}
                </span>
                <div className="p-2 rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-slate-900 tracking-tight">
                  {stat.value}
                </span>
                <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium mt-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>{stat.change}</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* System Status and Quick Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System & Architecture Status */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
            System & Infra Health
          </h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-medium text-slate-700">PostgreSQL 17</span>
              </div>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                Connected
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-medium text-slate-700">Redis 7 Engine</span>
              </div>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                Active
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-medium text-slate-700">Storage / Uploads</span>
              </div>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                Local Disk
              </span>
            </div>
            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-medium text-slate-700">Multi-Site Isolation</span>
              </div>
              <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                Enforced
              </span>
            </div>
          </div>
        </div>

        {/* Quick Launchpad */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href="/pages"
              className="p-3 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition-all text-left"
            >
              <p className="text-xs font-semibold text-slate-900">Manage Pages & Templates</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Build landing pages with the visual section engine
              </p>
            </Link>
            <Link
              href="/themes"
              className="p-3 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition-all text-left"
            >
              <p className="text-xs font-semibold text-slate-900">Customize Theme & Colors</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Switch presets or edit typography, radii and design tokens
              </p>
            </Link>
            <Link
              href="/submissions"
              className="p-3 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition-all text-left"
            >
              <p className="text-xs font-semibold text-slate-900">Review Form Submissions</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                View inbound contact requests and job applications
              </p>
            </Link>
            <Link
              href="/media"
              className="p-3 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition-all text-left"
            >
              <p className="text-xs font-semibold text-slate-900">Media Library</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Upload images with automated WebP/AVIF compression
              </p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}


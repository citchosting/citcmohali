'use client';
// apps/admin/src/app/(dashboard)/health/page.tsx

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { api } from '@/lib/api';
import {
  Server,
  Database,
  Cpu,
  HardDrive,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Clock,
  Layers,
  Activity,
  AlertCircle,
} from 'lucide-react';

interface HealthData {
  status: 'ok' | 'degraded' | 'error';
  timestamp: string;
  uptime: number;
  database: {
    connected: boolean;
    latencyMs: number;
  };
  redis: {
    connected: boolean;
    latencyMs: number;
  };
  storage: {
    uploadDir: string;
    totalFiles: number;
    totalBytes: number;
    totalMb: number;
  };
  node: {
    version: string;
    platform: string;
    memoryMb: {
      rss: number;
      heapTotal: number;
      heapUsed: number;
    };
  };
}

export default function SystemHealthPage() {
  const { user } = useAuth();
  const [data, setData] = useState<HealthData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadHealth() {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.get<HealthData>('/admin/system/health');
      setData(res);
    } catch (err: any) {
      setError(err?.message || 'Failed to query system health diagnostics');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadHealth();
  }, []);

  const formatUptime = (seconds: number) => {
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor((seconds % (3600 * 24)) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return `${d > 0 ? `${d}d ` : ''}${h}h ${m}m ${s}s`;
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">System & Infra Health</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time diagnostics for PostgreSQL 17, Redis 7, local NVMe storage, and the NestJS runtime.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => loadHealth()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Run Diagnostics</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* PostgreSQL */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              PostgreSQL 17
            </span>
            <Database className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex items-center gap-2">
            {data?.database.connected ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 text-red-500 shrink-0" />
            )}
            <span className="text-lg font-bold text-slate-900">
              {data?.database.connected ? 'Operational' : 'Disconnected'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-mono">
            Latency: <span className="font-semibold">{data?.database.latencyMs ?? '—'} ms</span>
          </p>
        </div>

        {/* Redis 7 */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Redis 7 Engine
            </span>
            <Activity className="w-4 h-4 text-rose-600" />
          </div>
          <div className="flex items-center gap-2">
            {data?.redis.connected ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 text-red-500 shrink-0" />
            )}
            <span className="text-lg font-bold text-slate-900">
              {data?.redis.connected ? 'Operational' : 'Disconnected'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-mono">
            Ping: <span className="font-semibold">{data?.redis.latencyMs ?? '—'} ms</span>
          </p>
        </div>

        {/* Storage / Uploads */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Uploads Storage
            </span>
            <HardDrive className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            <span className="text-lg font-bold text-slate-900">
              {data?.storage.totalMb ?? 0} MB
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {data?.storage.totalFiles ?? 0} media assets stored
          </p>
        </div>

        {/* Uptime */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Process Uptime
            </span>
            <Clock className="w-4 h-4 text-purple-600" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-slate-900 font-mono">
              {data ? formatUptime(data.uptime) : '—'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-mono">
            Node {data?.node.version || 'v20+'}
          </p>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Node Memory Breakdown */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
            Memory & Execution
          </h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-slate-100 text-xs">
              <span className="text-slate-600">RSS (Resident Set Size)</span>
              <span className="font-mono font-semibold text-slate-900">
                {data?.node.memoryMb.rss ?? 0} MB
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100 text-xs">
              <span className="text-slate-600">Heap Total</span>
              <span className="font-mono font-semibold text-slate-900">
                {data?.node.memoryMb.heapTotal ?? 0} MB
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100 text-xs">
              <span className="text-slate-600">Heap Used</span>
              <span className="font-mono font-semibold text-emerald-600">
                {data?.node.memoryMb.heapUsed ?? 0} MB
              </span>
            </div>
            <div className="flex items-center justify-between py-2 text-xs">
              <span className="text-slate-600">Platform OS</span>
              <span className="font-mono text-slate-700">{data?.node.platform ?? 'win32'}</span>
            </div>
          </div>
        </div>

        {/* Local Storage Directory & Security */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
            Storage & Upload Security
          </h2>
          <div className="space-y-3">
            <div className="py-2 border-b border-slate-100 text-xs">
              <span className="text-slate-500 block mb-1">Local Storage Root Path:</span>
              <span className="font-mono text-[11px] text-slate-800 bg-slate-50 p-2 rounded block break-all">
                {data?.storage.uploadDir || 'uploads/'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100 text-xs">
              <span className="text-slate-600">Third-Party Cloud Storage</span>
              <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                None (Zero S3 Leaks)
              </span>
            </div>
            <div className="flex items-center justify-between py-2 text-xs">
              <span className="text-slate-600">Automated Pipeline</span>
              <span className="font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                Sharp (AVIF + WebP + 4 Breakpoints)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


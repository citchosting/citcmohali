'use client';
// apps/admin/src/app/(dashboard)/audit/page.tsx

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { api } from '@/lib/api';
import {
  History,
  Search,
  Filter,
  Eye,
  X,
  AlertCircle,
  RefreshCw,
  Clock,
  Shield,
  FileCode,
} from 'lucide-react';

interface AuditLogItem {
  id: string;
  siteId?: string;
  userId?: string;
  action: string;
  resource: string;
  resourceId?: string;
  diff?: any;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
  user?: {
    name: string;
    email: string;
  };
}

export default function AuditLogPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(25);
  const [resourceFilter, setResourceFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Diff inspection modal
  const [inspectLog, setInspectLog] = useState<AuditLogItem | null>(null);

  async function loadLogs() {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });
      if (resourceFilter) params.append('resource', resourceFilter);
      if (actionFilter) params.append('action', actionFilter);

      const res = await api.get<{ items: AuditLogItem[]; total: number }>(
        `/admin/audit?${params.toString()}`,
      );
      setLogs(res.items || []);
      setTotal(res.total || 0);
    } catch (err: any) {
      setError(err?.message || 'Failed to load audit logs');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadLogs();
  }, [page, resourceFilter, actionFilter]);

  const filteredLogs = logs.filter((log) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      log.action.toLowerCase().includes(q) ||
      log.resource.toLowerCase().includes(q) ||
      log.user?.name?.toLowerCase().includes(q) ||
      log.user?.email?.toLowerCase().includes(q) ||
      log.resourceId?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">System Audit Log</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Immutable tracking of administrative actions, content modifications, logins, and system events.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => loadLogs()}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter and search controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-xs">
        <div className="flex items-center gap-3 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user, action, resource ID..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white"
            />
          </div>

          <select
            value={resourceFilter}
            onChange={(e) => {
              setResourceFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Resources</option>
            <option value="pages">Pages</option>
            <option value="services">Services</option>
            <option value="projects">Projects</option>
            <option value="posts">Blog Posts</option>
            <option value="media">Media</option>
            <option value="auth">Auth / Sessions</option>
            <option value="sites">Sites</option>
            <option value="users">Users</option>
          </select>

          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Actions</option>
            <option value="create">create</option>
            <option value="update">update</option>
            <option value="delete">delete</option>
            <option value="publish">publish</option>
            <option value="login">login</option>
            <option value="clone">clone</option>
          </select>
        </div>

        <span className="text-xs text-slate-500 font-medium">
          Showing {filteredLogs.length} of {total} events
        </span>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Resource</th>
                <th className="py-3 px-4">Resource ID</th>
                <th className="py-3 px-4">IP Address</th>
                <th className="py-3 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredLogs.map((log) => {
                const date = new Date(log.createdAt);
                return (
                  <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                    {/* Timestamp */}
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {date.toLocaleDateString()} {date.toLocaleTimeString()}
                    </td>

                    {/* User */}
                    <td className="py-3 px-4">
                      {log.user ? (
                        <div>
                          <p className="font-semibold text-slate-900">{log.user.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{log.user.email}</p>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">System / Anonymous</span>
                      )}
                    </td>

                    {/* Action */}
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                          log.action === 'create'
                            ? 'bg-emerald-50 text-emerald-700'
                            : log.action === 'update'
                            ? 'bg-blue-50 text-blue-700'
                            : log.action === 'delete'
                            ? 'bg-red-50 text-red-700'
                            : log.action === 'clone'
                            ? 'bg-purple-50 text-purple-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>

                    {/* Resource */}
                    <td className="py-3 px-4 font-semibold text-slate-800 capitalize">
                      {log.resource}
                    </td>

                    {/* Resource ID */}
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 truncate max-w-[140px]">
                      {log.resourceId || '—'}
                    </td>

                    {/* IP */}
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400">
                      {log.ipAddress || '—'}
                    </td>

                    {/* Inspect Diff */}
                    <td className="py-3 px-4 text-right">
                      {log.diff ? (
                        <button
                          type="button"
                          onClick={() => setInspectLog(log)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-[11px] font-medium transition-colors"
                        >
                          <FileCode className="w-3.5 h-3.5" />
                          <span>View Diff</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-300">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-xs text-slate-400">
                    No audit logs matching current criteria
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DIFF INSPECTION MODAL */}
      {inspectLog && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 max-h-[85vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Audit Event Diff</h3>
                <p className="text-xs text-slate-500">
                  {inspectLog.action} on {inspectLog.resource} ({inspectLog.resourceId || 'N/A'})
                </p>
              </div>
              <button
                onClick={() => setInspectLog(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 bg-slate-950 text-slate-200 font-mono text-xs rounded-b-xl">
              <pre className="whitespace-pre-wrap break-words">
                {JSON.stringify(inspectLog.diff, null, 2)}
              </pre>
            </div>

            <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setInspectLog(null)}
                className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg text-xs font-medium hover:bg-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


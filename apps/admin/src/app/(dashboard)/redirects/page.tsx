'use client';
// apps/admin/src/app/(dashboard)/redirects/page.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest } from '@/lib/api';
import {
  ArrowRightLeft,
  FileQuestion,
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  Search,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
} from 'lucide-react';

interface RedirectItem {
  id: string;
  from: string;
  to: string;
  code: number;
  hits: number;
  isActive: boolean;
  createdAt: string;
}

interface NotFoundItem {
  id: string;
  path: string;
  referrer: string | null;
  hits: number;
  lastSeenAt: string;
}

export default function RedirectsManagerPage() {
  const { activeSite } = useAuth();
  const siteId = activeSite?.siteId;

  const [activeTab, setActiveTab] = useState<'redirects' | '404s'>('redirects');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [redirects, setRedirects] = useState<RedirectItem[]>([]);
  const [notFoundLogs, setNotFoundLogs] = useState<NotFoundItem[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RedirectItem | null>(null);
  const [fromPath, setFromPath] = useState('');
  const [toPath, setToPath] = useState('');
  const [redirectCode, setRedirectCode] = useState<301 | 302>(301);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!siteId) return;
    setLoading(true);
    try {
      const [reds, notFounds] = await Promise.all([
        apiRequest<RedirectItem[]>(`/admin/redirects?search=${encodeURIComponent(search)}`, { siteId }),
        apiRequest<NotFoundItem[]>('/admin/not-found-logs', { siteId }),
      ]);
      setRedirects(reds || []);
      setNotFoundLogs(notFounds || []);
    } catch (err: unknown) {
      setFeedback({ type: 'error', message: (err as Error).message || 'Failed to load redirect rules' });
    } finally {
      setLoading(false);
    }
  }, [siteId, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenAddModal = (initialFrom: string = '') => {
    setEditingItem(null);
    setFromPath(initialFrom);
    setToPath('');
    setRedirectCode(301);
    setIsActive(true);
    setModalOpen(true);
  };

  const handleOpenEditModal = (item: RedirectItem) => {
    setEditingItem(item);
    setFromPath(item.from);
    setToPath(item.to);
    setRedirectCode(item.code as 301 | 302);
    setIsActive(item.isActive);
    setModalOpen(true);
  };

  const handleSaveRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteId) return;
    setSaving(true);
    setFeedback(null);

    const payload = {
      from: fromPath.startsWith('/') ? fromPath : `/${fromPath}`,
      to: toPath,
      code: redirectCode,
      isActive,
    };

    try {
      if (editingItem) {
        await apiRequest(`/admin/redirects/${editingItem.id}`, {
          method: 'PUT',
          siteId,
          body: payload,
        });
        setFeedback({ type: 'success', message: 'Redirect updated successfully!' });
      } else {
        await apiRequest('/admin/redirects', {
          method: 'POST',
          siteId,
          body: payload,
        });
        setFeedback({ type: 'success', message: 'New redirect rule created!' });
      }
      setModalOpen(false);
      loadData();
    } catch (err: unknown) {
      setFeedback({ type: 'error', message: (err as Error).message || 'Failed to save redirect' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRedirect = async (id: string) => {
    if (!siteId || !confirm('Are you sure you want to delete this redirect rule?')) return;
    try {
      await apiRequest(`/admin/redirects/${id}`, {
        method: 'DELETE',
        siteId,
      });
      setFeedback({ type: 'success', message: 'Redirect deleted.' });
      loadData();
    } catch (err: unknown) {
      setFeedback({ type: 'error', message: (err as Error).message || 'Failed to delete' });
    }
  };

  const handleToggleActive = async (item: RedirectItem) => {
    if (!siteId) return;
    try {
      await apiRequest(`/admin/redirects/${item.id}`, {
        method: 'PUT',
        siteId,
        body: { isActive: !item.isActive },
      });
      loadData();
    } catch (err: unknown) {
      setFeedback({ type: 'error', message: (err as Error).message });
    }
  };

  const handleClearNotFoundLogs = async () => {
    if (!siteId || !confirm('Clear all logged 404 paths?')) return;
    try {
      await apiRequest('/admin/not-found-logs/clear', {
        method: 'POST',
        siteId,
      });
      setFeedback({ type: 'success', message: '404 logs cleared.' });
      loadData();
    } catch (err: unknown) {
      setFeedback({ type: 'error', message: (err as Error).message });
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <ArrowRightLeft className="w-6 h-6 text-blue-600" />
            <span>URL Redirects &amp; 404 Monitor</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Preserve link equity with 301/302 redirects and monitor incoming 404 errors.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleOpenAddModal()}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Redirect</span>
          </button>
        </div>
      </div>

      {/* Feedback banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-px">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('redirects')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === 'redirects'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <ArrowRightLeft className="w-4 h-4" />
            <span>Active Redirects ({redirects.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('404s')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === '404s'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <FileQuestion className="w-4 h-4" />
            <span>404 Not Found Log ({notFoundLogs.length})</span>
          </button>
        </div>

        {activeTab === '404s' && notFoundLogs.length > 0 && (
          <button
            onClick={handleClearNotFoundLogs}
            className="text-xs text-rose-600 hover:text-rose-700 font-medium cursor-pointer"
          >
            Clear Log
          </button>
        )}
      </div>

      {/* TAB 1: ACTIVE REDIRECTS TABLE */}
      {activeTab === 'redirects' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search source or target path..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">From Path</th>
                  <th className="py-3 px-4">Redirect To</th>
                  <th className="py-3 px-4">HTTP Status</th>
                  <th className="py-3 px-4">Hits</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs text-slate-700 dark:text-slate-300">
                {redirects.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No redirects defined yet. Click &quot;Add Redirect&quot; above to set up permanent 301 rules.
                    </td>
                  </tr>
                ) : (
                  redirects.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-medium">
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(r)}
                          className="text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 font-semibold hover:underline text-left"
                        >
                          {r.from}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-slate-300">
                        {r.to}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                          {r.code}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                        {r.hits}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => handleToggleActive(r)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                            r.isActive
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {r.isActive ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors border border-transparent hover:border-blue-200 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRedirect(r.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer transition-colors"
                            title="Delete rule"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: 404 NOT FOUND LOG */}
      {activeTab === '404s' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">Requested 404 Path</th>
                <th className="py-3 px-4">Referrer</th>
                <th className="py-3 px-4">Hit Count</th>
                <th className="py-3 px-4">Last Seen</th>
                <th className="py-3 px-4 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs text-slate-700 dark:text-slate-300">
              {notFoundLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    No 404 missing pages logged.
                  </td>
                </tr>
              ) : (
                notFoundLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-medium text-rose-600 dark:text-rose-400">
                      {log.path}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 truncate max-w-[200px]">
                      {log.referrer || 'Direct request'}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                      {log.hits}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                      {new Date(log.lastSeenAt).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleOpenAddModal(log.path)}
                        className="px-2.5 py-1 text-xs font-semibold bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-300 rounded-lg cursor-pointer transition-colors"
                      >
                        Create Redirect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ADD / EDIT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingItem ? 'Edit Redirect' : 'Add New Redirect'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRedirect} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Source Path (From)
                </label>
                <input
                  type="text"
                  required
                  value={fromPath}
                  onChange={(e) => setFromPath(e.target.value)}
                  placeholder="/old-service-page"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
                <p className="text-[10px] text-slate-400">Must start with a leading slash.</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Target Destination (To)
                </label>
                <input
                  type="text"
                  required
                  value={toPath}
                  onChange={(e) => setToPath(e.target.value)}
                  placeholder="/services/cloud-migration or https://..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    HTTP Redirect Code
                  </label>
                  <select
                    value={redirectCode}
                    onChange={(e) => setRedirectCode(Number(e.target.value) as 301 | 302)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  >
                    <option value={301}>301 Permanent</option>
                    <option value={302}>302 Temporary</option>
                  </select>
                </div>

                <div className="space-y-1.5 flex flex-col justify-end">
                  <label className="flex items-center gap-2 cursor-pointer pb-2 text-xs text-slate-700 dark:text-slate-300 font-medium">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>Active rule</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Redirect'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

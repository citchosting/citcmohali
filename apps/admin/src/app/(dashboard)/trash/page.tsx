'use client';
// apps/admin/src/app/(dashboard)/trash/page.tsx

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { api } from '@/lib/api';
import {
  Trash2,
  RotateCcw,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  Search,
  FileText,
  Briefcase,
  Building2,
  FolderKanban,
  Newspaper,
  HelpCircle,
} from 'lucide-react';

interface TrashItem {
  id: string;
  type: 'page' | 'service' | 'industry' | 'project' | 'post' | 'faq' | 'job';
  title: string;
  slug?: string;
  deletedAt: string;
}

export default function TrashPage() {
  const { user, activeSite } = useAuth();
  const [items, setItems] = useState<TrashItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadTrash() {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.get<TrashItem[]>('/admin/trash');
      setItems(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to load trash items');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadTrash();
  }, [activeSite?.siteId]);

  const handleRestore = async (type: string, id: string) => {
    try {
      await api.post(`/admin/trash/${type}/${id}/restore`, {});
      await loadTrash();
    } catch (err: any) {
      alert(err?.message || 'Failed to restore item');
    }
  };

  const handlePurge = async (type: string, id: string) => {
    if (!confirm('This will permanently delete this item and cannot be undone. Proceed?')) {
      return;
    }
    try {
      await api.delete(`/admin/trash/${type}/${id}/purge`);
      await loadTrash();
    } catch (err: any) {
      alert(err?.message || 'Failed to permanently delete item');
    }
  };

  const handleEmptyTrash = async () => {
    if (
      !confirm(
        'Are you sure you want to permanently delete ALL soft-deleted items for this site? This action is irreversible.',
      )
    ) {
      return;
    }
    try {
      await api.delete('/admin/trash/empty');
      await loadTrash();
    } catch (err: any) {
      alert(err?.message || 'Failed to empty trash');
    }
  };

  const filteredItems = items.filter((item) => {
    if (typeFilter !== 'all' && item.type !== typeFilter) return false;
    if (search && !item.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const getIcon = (type: string) => {
    switch (type) {
      case 'page':
        return <FileText className="w-4 h-4 text-blue-500" />;
      case 'service':
        return <Briefcase className="w-4 h-4 text-emerald-500" />;
      case 'industry':
        return <Building2 className="w-4 h-4 text-purple-500" />;
      case 'project':
        return <FolderKanban className="w-4 h-4 text-amber-500" />;
      case 'post':
        return <Newspaper className="w-4 h-4 text-rose-500" />;
      default:
        return <HelpCircle className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Trash & Soft-Deletes</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Restore deleted pages, services and posts back to published state, or permanently purge them.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => loadTrash()}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          {items.length > 0 && user?.isSuperAdmin && (
            <button
              onClick={handleEmptyTrash}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>Empty Trash</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter and search bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-xs">
        <div className="flex items-center gap-3 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Content Types</option>
            <option value="page">Pages</option>
            <option value="service">Services</option>
            <option value="industry">Industries</option>
            <option value="project">Projects</option>
            <option value="post">Blog Posts</option>
            <option value="faq">FAQs</option>
            <option value="job">Jobs</option>
          </select>
        </div>

        <span className="text-xs text-slate-500 font-medium">
          {filteredItems.length} item{filteredItems.length !== 1 ? 's' : ''} in trash
        </span>
      </div>

      {/* Items List */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
        {filteredItems.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Deleted At</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredItems.map((item) => (
                  <tr key={`${item.type}-${item.id}`} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 rounded-lg bg-slate-100">{getIcon(item.type)}</div>
                        <div>
                          <p className="font-semibold text-slate-900">{item.title}</p>
                          {item.slug && (
                            <p className="text-[10px] text-slate-400 font-mono">/{item.slug}</p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="capitalize px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium text-[11px]">
                        {item.type}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-400 text-[11px] font-mono whitespace-nowrap">
                      {new Date(item.deletedAt).toLocaleDateString()}{' '}
                      {new Date(item.deletedAt).toLocaleTimeString()}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleRestore(item.type, item.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Restore</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePurge(item.type, item.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition-colors"
                          title="Purge permanently"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Purge</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-slate-400 text-xs">
            <Trash2 className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p>Trash is empty. No soft-deleted items found.</p>
          </div>
        )}
      </div>
    </div>
  );
}


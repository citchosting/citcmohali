'use client';
// apps/admin/src/app/(dashboard)/projects/page.tsx

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest, ApiError } from '@/lib/api';
import { CitcEditor } from '@/components/editor';
import {
  FolderKanban,
  Plus,
  Edit3,
  Pencil,
  Trash2,
  CheckCircle,
  Clock,
  Search,
  X,
  Save,
  Loader2,
  Globe,
} from 'lucide-react';

interface ProjectItem {
  id: string;
  title: string;
  slug: string;
  client: string;
  excerpt: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  challenge: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  solution: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  results: any;
  status: 'DRAFT' | 'PUBLISHED' | 'SCHEDULED';
  featured: boolean;
  sortOrder: number;
}

export default function ProjectsAdminPage() {
  const { activeSite } = useAuth();
  const siteId = activeSite?.siteId;

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [error, setError] = useState<string | null>(null);

  // Modal State
  const [editingItem, setEditingItem] = useState<ProjectItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchProjects = async () => {
    if (!siteId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<ProjectItem[]>('/admin/projects');
      setProjects(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to load projects';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [siteId]);

  const handleOpenNew = () => {
    setEditingItem({
      id: '',
      title: '',
      slug: '',
      client: '',
      excerpt: '',
      challenge: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Legacy mainframe architecture caused bottleneck latencies...' }] }] },
      solution: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Engineered event-driven cloud architecture with Kafka and Go microservices...' }] }] },
      results: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Reduced latencies by 85% and cut cloud operating costs by 40%...' }] }] },
      status: 'PUBLISHED',
      featured: true,
      sortOrder: projects.length,
    });
    setIsNew(true);
    setModalOpen(true);
  };

  const handleOpenEdit = (item: ProjectItem) => {
    setEditingItem(item);
    setIsNew(false);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !siteId) return;
    setSaving(true);
    setError(null);

    try {
      if (isNew) {
        await apiRequest('/admin/projects', {
          method: 'POST',
          body: JSON.stringify(editingItem),
        });
      } else {
        await apiRequest(`/admin/projects/${editingItem.id}`, {
          method: 'PUT',
          body: JSON.stringify(editingItem),
        });
      }
      setModalOpen(false);
      await fetchProjects();
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Save failed';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete case study "${title}"?`)) return;
    try {
      await apiRequest(`/admin/projects/${id}`, { method: 'DELETE' });
      await fetchProjects();
    } catch (err: unknown) {
      alert(err instanceof ApiError ? err.message : 'Delete failed');
    }
  };

  const filtered = projects.filter((p) => {
    const matchSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.client.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Portfolio & Case Studies</h1>
          <p className="text-xs text-slate-500">
            Showcase delivered client projects, enterprise metrics, challenge-solution-results narratives.
          </p>
        </div>

        <button
          onClick={handleOpenNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Case Study</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {error}
        </div>
      )}

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-white rounded-xl border border-slate-200 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search case studies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-auto">
          {['ALL', 'PUBLISHED', 'DRAFT'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Loading case studies...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FolderKanban className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs text-slate-500 font-medium">No case studies found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Project & Client</th>
                  <th className="py-3 px-4">Slug</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors group">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(item)}
                        className="text-left font-semibold text-slate-900 group-hover:text-blue-600 transition-colors flex items-center gap-2"
                      >
                        <div className="w-7 h-7 rounded-md bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold shrink-0">
                          <FolderKanban className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <span className="hover:underline">{item.title}</span>
                          <p className="text-[11px] text-slate-400 font-normal">
                            Client: {item.client || 'Confidential'}
                          </p>
                        </div>
                      </button>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500">/portfolio/{item.slug}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          item.status === 'PUBLISHED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.status === 'PUBLISHED' ? (
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Clock className="w-3 h-3 text-amber-600" />
                        )}
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-mono">{item.sortOrder}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-blue-600 hover:bg-blue-50 transition-colors border border-transparent hover:border-blue-200"
                          title="Edit Case Study"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id, item.title)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Editor Modal */}
      {modalOpen && editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-base font-bold text-slate-900">
                {isNew ? 'New Case Study' : `Edit: ${editingItem.title}`}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Project Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingItem.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      const slug = isNew
                        ? title
                            .toLowerCase()
                            .replace(/[^\w-]+/g, '-')
                            .replace(/--+/g, '-')
                        : editingItem.slug;
                      setEditingItem({ ...editingItem, title, slug });
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. Next-Gen Core Banking Platform"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Client</label>
                  <input
                    type="text"
                    value={editingItem.client}
                    onChange={(e) => setEditingItem({ ...editingItem, client: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                    placeholder="e.g. Apex Financial Corp"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  URL Slug *
                </label>
                <input
                  type="text"
                  required
                  value={editingItem.slug}
                  onChange={(e) => setEditingItem({ ...editingItem, slug: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="next-gen-core-banking-platform"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Project Excerpt *
                </label>
                <textarea
                  rows={2}
                  required
                  value={editingItem.excerpt}
                  onChange={(e) => setEditingItem({ ...editingItem, excerpt: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="Summary for cards and meta description..."
                />
              </div>

              {/* Challenge Narrative */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  The Challenge (TipTap Editor)
                </label>
                <CitcEditor
                  value={editingItem.challenge}
                  onChange={(val) => setEditingItem({ ...editingItem, challenge: val })}
                  profile="full"
                />
              </div>

              {/* Solution Narrative */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  The Solution Architecture (TipTap Editor)
                </label>
                <CitcEditor
                  value={editingItem.solution}
                  onChange={(val) => setEditingItem({ ...editingItem, solution: val })}
                  profile="full"
                />
              </div>

              {/* Results Narrative */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Impact & Results (TipTap Editor)
                </label>
                <CitcEditor
                  value={editingItem.results}
                  onChange={(val) => setEditingItem({ ...editingItem, results: val })}
                  profile="full"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={editingItem.status}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        status: e.target.value as 'DRAFT' | 'PUBLISHED',
                      })
                    }
                    className="w-full p-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800"
                  >
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={editingItem.sortOrder}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, sortOrder: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>Save Case Study</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


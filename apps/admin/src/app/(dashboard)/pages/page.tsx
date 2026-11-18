'use client';
// apps/admin/src/app/(dashboard)/pages/page.tsx

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest, ApiError } from '@/lib/api';
import {
  FileText,
  Plus,
  Edit3,
  Pencil,
  Trash2,
  ExternalLink,
  CheckCircle,
  Clock,
  Archive,
  AlertTriangle,
  Home,
  Check,
} from 'lucide-react';

interface PageItem {
  id: string;
  title: string;
  slug: string;
  isHomepage: boolean;
  status: 'DRAFT' | 'PUBLISHED' | 'SCHEDULED' | 'ARCHIVED';
  locale: string;
  publishedAt?: string;
  scheduledAt?: string;
  updatedAt: string;
  _count?: { revisions: number };
}

export default function PagesListPage() {
  const { activeSite } = useAuth();
  const siteId = activeSite?.siteId;

  const [pages, setPages] = useState<PageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // New Page Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [template, setTemplate] = useState('landing');
  const [isHomepage, setIsHomepage] = useState(false);
  const [creating, setCreating] = useState(false);

  const fetchPages = async () => {
    if (!siteId) return;
    setLoading(true);
    try {
      const res = await apiRequest<PageItem[]>('/admin/pages', { siteId });
      setPages(res || []);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to load pages';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPages();
  }, [siteId]);

  const handleCreatePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteId) return;
    setCreating(true);
    setError(null);
    try {
      await apiRequest<PageItem>('/admin/pages', {
        method: 'POST',
        siteId,
        body: {
          title: newTitle,
          slug: isHomepage ? '' : newSlug || newTitle.toLowerCase().replace(/\s+/g, '-'),
          isHomepage,
          template,
        },
      });
      setIsModalOpen(false);
      setNewTitle('');
      setNewSlug('');
      setTemplate('landing');
      setIsHomepage(false);
      setSuccess('Page created successfully.');
      setTimeout(() => setSuccess(null), 3000);
      fetchPages();
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to create page';
      setError(msg);
    } finally {
      setCreating(false);
    }
  };

  const handleDeletePage = async (page: PageItem) => {
    if (!siteId || page.isHomepage) return;
    if (!confirm(`Are you sure you want to delete page "${page.title}"?`)) return;

    try {
      await apiRequest(`/admin/pages/${page.id}`, {
        method: 'DELETE',
        siteId,
      });
      setSuccess('Page deleted.');
      setTimeout(() => setSuccess(null), 3000);
      fetchPages();
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to delete page';
      setError(msg);
    }
  };

  const getStatusBadge = (status: PageItem['status']) => {
    switch (status) {
      case 'PUBLISHED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
            <CheckCircle className="w-3 h-3 text-emerald-600" />
            <span>Published</span>
          </span>
        );
      case 'SCHEDULED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800">
            <Clock className="w-3 h-3 text-purple-600" />
            <span>Scheduled</span>
          </span>
        );
      case 'DRAFT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
            <span>Draft</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
            <Archive className="w-3 h-3 text-slate-500" />
            <span>Archived</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <FileText className="w-6 h-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Pages & Page Builder</h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Build, edit, reorder, and schedule modular responsive pages using the CITC visual page builder.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Page</span>
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 font-bold">
            ✕
          </button>
        </div>
      )}
      {success && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess(null)} className="text-emerald-500 hover:text-emerald-700 font-bold">
            ✕
          </button>
        </div>
      )}

      {/* Pages Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-slate-400">Loading pages...</div>
        ) : pages.length === 0 ? (
          <div className="py-16 text-center border-dashed border-2 border-slate-200 m-6 rounded-lg">
            <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">No pages found.</p>
            <p className="text-xs text-slate-400 mt-1 mb-4">Create your first modular page to get started.</p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Page</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3.5">Page Title</th>
                  <th className="px-6 py-3.5">Path / Slug</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Revisions</th>
                  <th className="px-6 py-3.5">Last Updated</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pages.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {p.isHomepage ? (
                          <Home className="w-4 h-4 text-blue-600 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <Link
                          href={`/pages/${p.id}/builder`}
                          className="font-bold text-slate-900 hover:text-blue-600 transition-colors"
                        >
                          {p.title}
                        </Link>
                        {p.isHomepage && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            Home
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-[11px] text-slate-500">
                      /{p.slug}
                    </td>
                    <td className="px-6 py-4">{getStatusBadge(p.status)}</td>
                    <td className="px-6 py-4 text-slate-500">
                      {p._count?.revisions || 0} revisions
                    </td>
                    <td className="px-6 py-4 text-slate-400">
                      {new Date(p.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/pages/${p.id}/builder`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-xs transition-colors border border-blue-200"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </Link>

                        <a
                          href={`http://localhost:3000/${p.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 hover:text-slate-900 hover:bg-slate-100 rounded text-slate-400"
                          title="Open live page in new tab"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>

                        {!p.isHomepage && (
                          <button
                            onClick={() => handleDeletePage(p)}
                            className="p-1.5 hover:text-red-600 hover:bg-red-50 rounded text-slate-400 cursor-pointer"
                            title="Delete page"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE PAGE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Create New Modular Page</h3>

            <form onSubmit={handleCreatePage} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Page Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Enterprise Cloud Solutions"
                  value={newTitle}
                  onChange={(e) => {
                    setNewTitle(e.target.value);
                    if (!newSlug) {
                      setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-'));
                    }
                  }}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {!isHomepage && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    URL Slug Path
                  </label>
                  <div className="flex items-center">
                    <span className="px-3 py-2 bg-slate-100 border border-r-0 border-slate-300 rounded-l-lg text-xs font-mono text-slate-500">
                      /
                    </span>
                    <input
                      type="text"
                      required={!isHomepage}
                      placeholder="cloud-solutions"
                      value={newSlug}
                      onChange={(e) => setNewSlug(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-r-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Page Template</label>
                <select
                  value={template}
                  onChange={(e) => setTemplate(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="landing">Landing Page (Hero + Social Proof + Features + CTA)</option>
                  <option value="service-detail">Service Detail (Hero + Capabilities + Process + Projects + FAQ)</option>
                  <option value="case-study">Case Study (Hero + Challenge/Solution/Results + Testimonial + Related)</option>
                  <option value="contact">Contact (Hero + Contact Info + Form + Map/Locations)</option>
                  <option value="blank">Blank (empty page)</option>
                </select>
              </div>

              <div className="pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isHomepage}
                    onChange={(e) => setIsHomepage(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <span>Set as site homepage</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
                >
                  {creating ? 'Creating...' : 'Create & Open Builder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

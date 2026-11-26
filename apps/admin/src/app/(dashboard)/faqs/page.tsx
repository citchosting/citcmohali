'use client';
// apps/admin/src/app/(dashboard)/faqs/page.tsx

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest, ApiError } from '@/lib/api';
import { HelpCircle, Plus, X, Trash2 } from 'lucide-react';
import { CitcEditor } from '@/components/editor/citc-editor';
import { DataTable, ColumnDef, ExtraAction } from '@/components/ui/data-table';

interface FaqItem {
  id: string;
  question: string;
  answer: unknown;
  group?: string;
  scope?: 'CENTRE' | 'COURSE' | 'GENERAL';
  courseId?: string;
  sortOrder: number;
}

export default function FaqsAdminPage() {
  const { activeSite } = useAuth();
  const siteId = activeSite?.siteId;

  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingItem, setEditingItem] = useState<FaqItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchFaqs = async () => {
    if (!siteId) return;
    setLoading(true);
    try {
      const data = await apiRequest<FaqItem[]>('/admin/faqs');
      setFaqs(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Failed to load FAQs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFaqs();
  }, [siteId]);

  const handleOpenNew = () => {
    setEditingItem({
      id: '',
      question: '',
      answer: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '' }] }] },
      group: 'General',
      scope: 'CENTRE',
      sortOrder: faqs.length,
    });
    setIsNew(true);
    setModalOpen(true);
  };

  const handleOpenEdit = (item: FaqItem) => {
    setEditingItem({ ...item });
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
        await apiRequest('/admin/faqs', {
          method: 'POST',
          body: JSON.stringify(editingItem),
        });
      } else {
        await apiRequest(`/admin/faqs/${editingItem.id}`, {
          method: 'PUT',
          body: JSON.stringify(editingItem),
        });
      }
      setModalOpen(false);
      await fetchFaqs();
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: FaqItem) => {
    if (!confirm(`Delete FAQ "${item.question}"?`)) return;
    try {
      await apiRequest(`/admin/faqs/${item.id}`, { method: 'DELETE' });
      await fetchFaqs();
    } catch (err: unknown) {
      alert(err instanceof ApiError ? err.message : 'Delete failed');
    }
  };

  const columns: ColumnDef<FaqItem>[] = [
    {
      key: 'question',
      header: 'Question',
      isTitle: true,
      render: (item) => (
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-blue-600 shrink-0" />
          <span className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
            {item.question}
          </span>
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Scope',
      render: (item) => (
        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
          {item.scope || 'GENERAL'}
        </span>
      ),
    },
    {
      key: 'group',
      header: 'Group',
      render: (item) => <span className="text-slate-500 font-medium">{item.group || 'General'}</span>,
    },
    {
      key: 'sortOrder',
      header: 'Order',
      render: (item) => <span className="text-slate-500 font-mono">{item.sortOrder}</span>,
    },
  ];

  const extraActions: ExtraAction<FaqItem>[] = [
    {
      label: 'Delete',
      icon: Trash2,
      variant: 'danger',
      onClick: handleDelete,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-blue-600" />
            <span>Frequently Asked Questions</span>
          </h1>
          <p className="text-xs text-slate-500">Manage knowledge base, technical FAQs, and client queries.</p>
        </div>
        <button
          onClick={handleOpenNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add FAQ</span>
        </button>
      </div>

      {(() => {
        const centreCount = faqs.filter((f) => f.scope === 'CENTRE' || f.scope === 'COURSE').length;
        const generalCount = faqs.length - centreCount;
        const pct = faqs.length > 0 ? Math.round((centreCount / faqs.length) * 100) : 100;
        return (
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <span className="font-medium text-slate-700">
              Scope Breakdown: <strong>{centreCount} centre</strong> / <strong>{generalCount} general</strong> ({pct}% centre-specific)
            </span>
            {faqs.length > 0 && pct < 50 && (
              <span className="text-amber-700 font-medium">
                Warning: Less than 50% of FAQs are centre-specific. Add local centre FAQs for better SEO/GEO.
              </span>
            )}
          </div>
        );
      })()}

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

      <DataTable
        data={faqs}
        columns={columns}
        loading={loading}
        onEdit={handleOpenEdit}
        extraActions={extraActions}
        emptyMessage="No FAQs found. Add your first question above."
        searchable
      />

      {modalOpen && editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-base font-bold text-slate-900">{isNew ? 'Add FAQ' : 'Edit FAQ'}</h2>
              <button onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Question *</label>
                <input
                  type="text"
                  required
                  value={editingItem.question}
                  onChange={(e) => setEditingItem({ ...editingItem, question: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  placeholder="e.g. How do you guarantee zero-downtime database migration?"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Group / Category</label>
                  <input
                    type="text"
                    value={editingItem.group || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, group: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                    placeholder="e.g. Admissions / Fees / Placement"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Scope</label>
                  <select
                    value={editingItem.scope || 'GENERAL'}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, scope: e.target.value as 'CENTRE' | 'COURSE' | 'GENERAL' })
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  >
                    <option value="CENTRE">CENTRE (Centre-specific)</option>
                    <option value="COURSE">COURSE (Course-specific)</option>
                    <option value="GENERAL">GENERAL</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Answer (Rich Text)</label>
                <CitcEditor
                  value={editingItem.answer}
                  onChange={(ans) => setEditingItem({ ...editingItem, answer: ans })}
                  profile="basic"
                />
              </div>
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save FAQ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';
// apps/admin/src/app/(dashboard)/student-stories/page.tsx

import React, { useEffect, useState } from 'react';
import { apiRequest, ApiError } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { MediaField } from '@/components/media';
import { Plus, Trash2, X, Loader2 } from 'lucide-react';

interface StoryItem {
  id: string;
  name: string;
  slug: string;
  photoId?: string;
  companyName?: string;
  role?: string;
  quote: string;
  consentGiven: boolean;
  status: string;
  sortOrder: number;
}

export default function StudentStoriesPage() {
  const [items, setItems] = useState<StoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<StoryItem> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<StoryItem[]>('/admin/collections/student-stories');
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load student stories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      if (editing.id) {
        await apiRequest(`/admin/collections/student-stories/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
      } else {
        await apiRequest('/admin/collections/student-stories', {
          method: 'POST',
          body: JSON.stringify(editing),
        });
      }
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: StoryItem) => {
    if (!confirm(`Delete story for "${row.name}"?`)) return;
    await apiRequest(`/admin/collections/student-stories/${row.id}`, { method: 'DELETE' });
    await load();
  };

  const columns: ColumnDef<StoryItem>[] = [
    { key: 'name', header: 'Student', isTitle: true },
    { key: 'companyName', header: 'Company', render: (r) => r.companyName || '—' },
    { key: 'role', header: 'Role', render: (r) => r.role || '—' },
    { key: 'consentGiven', header: 'Consent', render: (r) => (r.consentGiven ? 'Yes' : 'No') },
    { key: 'status', header: 'Status' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Stories</h1>
          <p className="text-sm text-slate-500">Student placement stories. Consent is required before publishing.</p>
        </div>
        <button
          onClick={() =>
            setEditing({
              name: '',
              slug: '',
              quote: '',
              consentGiven: false,
              status: 'DRAFT',
              sortOrder: items.length,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Add Story
        </button>
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

      <DataTable
        data={items}
        columns={columns}
        loading={loading}
        onEdit={(r) => setEditing({ ...r })}
        extraActions={[{ label: 'Delete', icon: Trash2, variant: 'danger', onClick: handleDelete }]}
      />

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{editing.id ? 'Edit Student Story' : 'New Student Story'}</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Student Name *</label>
                <input
                  type="text"
                  required
                  value={editing.name || ''}
                  onChange={(e) => {
                    const name = e.target.value;
                    const slug = !editing.id
                      ? name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
                      : editing.slug;
                    setEditing({ ...editing, name, slug });
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Slug *</label>
                <input
                  type="text"
                  required
                  value={editing.slug || ''}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Company</label>
                <input
                  type="text"
                  value={editing.companyName || ''}
                  onChange={(e) => setEditing({ ...editing, companyName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
                <input
                  type="text"
                  value={editing.role || ''}
                  onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Quote *</label>
              <textarea
                rows={3}
                required
                value={editing.quote || ''}
                onChange={(e) => setEditing({ ...editing, quote: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <MediaField
              label="Student Photo"
              value={editing.photoId || ''}
              onChange={(id) => setEditing({ ...editing, photoId: id || undefined })}
            />
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(editing.consentGiven)}
                  onChange={(e) => setEditing({ ...editing, consentGiven: e.target.checked })}
                />
                Written consent obtained
              </label>
              <select
                value={editing.status || 'DRAFT'}
                onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                className="px-2.5 py-1 border border-slate-300 rounded text-xs"
              >
                <option value="DRAFT">DRAFT</option>
                <option value="PUBLISHED">PUBLISHED</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-sm text-slate-600">
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}


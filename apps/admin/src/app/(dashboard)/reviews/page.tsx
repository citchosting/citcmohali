'use client';
// apps/admin/src/app/(dashboard)/reviews/page.tsx

import React, { useEffect, useState } from 'react';
import { apiRequest, ApiError } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { MediaField } from '@/components/media';
import { Plus, Trash2, X, Loader2 } from 'lucide-react';

interface ReviewItem {
  id: string;
  authorName: string;
  rating: number;
  text: string;
  source: string;
  reviewDate: string;
  reviewUrl?: string;
  authorPhotoId?: string;
  featured: boolean;
}

export default function ReviewsPage() {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<ReviewItem> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<ReviewItem[]>('/admin/collections/reviews');
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load reviews');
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
    try {
      if (editing.id) {
        await apiRequest(`/admin/collections/reviews/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
      } else {
        await apiRequest('/admin/collections/reviews', {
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

  const handleDelete = async (row: ReviewItem) => {
    if (!confirm(`Delete review by "${row.authorName}"?`)) return;
    await apiRequest(`/admin/collections/reviews/${row.id}`, { method: 'DELETE' });
    await load();
  };

  const columns: ColumnDef<ReviewItem>[] = [
    { key: 'authorName', header: 'Reviewer', isTitle: true },
    { key: 'source', header: 'Source' },
    { key: 'rating', header: 'Rating', render: (r) => `${r.rating} ★` },
    {
      key: 'reviewDate',
      header: 'Date',
      render: (r) => new Date(r.reviewDate).toLocaleDateString('en-IN'),
    },
    { key: 'featured', header: 'Featured', render: (r) => (r.featured ? 'Yes' : 'No') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reviews</h1>
          <p className="text-sm text-slate-500">Student & Google reviews displayed on the centre website.</p>
        </div>
        <button
          onClick={() =>
            setEditing({
              authorName: '',
              rating: 5,
              text: '',
              source: 'GOOGLE',
              reviewDate: new Date().toISOString().slice(0, 10),
              featured: true,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Add Review
        </button>
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

      <DataTable
        data={items}
        columns={columns}
        loading={loading}
        onEdit={(r) => setEditing({ ...r, reviewDate: r.reviewDate.slice(0, 10) })}
        extraActions={[{ label: 'Delete', icon: Trash2, variant: 'danger', onClick: handleDelete }]}
      />

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{editing.id ? 'Edit Review' : 'New Review'}</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Author Name *</label>
                <input
                  type="text"
                  required
                  value={editing.authorName || ''}
                  onChange={(e) => setEditing({ ...editing, authorName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Source</label>
                <select
                  value={editing.source || 'GOOGLE'}
                  onChange={(e) => setEditing({ ...editing, source: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="GOOGLE">GOOGLE</option>
                  <option value="JUSTDIAL">JUSTDIAL</option>
                  <option value="OTHER">OTHER</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Rating (1-5)</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={editing.rating ?? 5}
                  onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Review Date</label>
                <input
                  type="date"
                  value={editing.reviewDate || ''}
                  onChange={(e) => setEditing({ ...editing, reviewDate: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Review Text *</label>
              <textarea
                rows={3}
                required
                value={editing.text || ''}
                onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <MediaField
              label="Author Photo"
              value={editing.authorPhotoId || ''}
              onChange={(id) => setEditing({ ...editing, authorPhotoId: id || undefined })}
            />
            <label className="inline-flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(editing.featured)}
                onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
              />
              Featured on Homepage
            </label>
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


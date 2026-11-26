'use client';
// apps/admin/src/app/(dashboard)/gallery/page.tsx

import React, { useEffect, useState } from 'react';
import { apiRequest, ApiError } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { MediaField } from '@/components/media';
import { Plus, Trash2, X, Loader2 } from 'lucide-react';

interface GalleryItem {
  id: string;
  title: string;
  slug: string;
  coverId?: string;
  items: Array<{ mediaId: string; caption?: string }>;
  status: string;
  sortOrder: number;
}

export default function GalleryPage() {
  const [albums, setAlbums] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<GalleryItem> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<GalleryItem[]>('/admin/collections/gallery');
      setAlbums(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load gallery');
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
        await apiRequest(`/admin/collections/gallery/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
      } else {
        await apiRequest('/admin/collections/gallery', {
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

  const handleDelete = async (row: GalleryItem) => {
    if (!confirm(`Delete album "${row.title}"?`)) return;
    await apiRequest(`/admin/collections/gallery/${row.id}`, { method: 'DELETE' });
    await load();
  };

  const columns: ColumnDef<GalleryItem>[] = [
    { key: 'title', header: 'Album Title', isTitle: true },
    { key: 'slug', header: 'Slug' },
    { key: 'count', header: 'Photos', render: (r) => (Array.isArray(r.items) ? r.items.length : 0) },
    { key: 'status', header: 'Status' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gallery Albums</h1>
          <p className="text-sm text-slate-500">Classroom, lab, and event photo albums.</p>
        </div>
        <button
          onClick={() => setEditing({ title: '', slug: '', items: [], status: 'PUBLISHED', sortOrder: albums.length })}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Add Album
        </button>
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

      <DataTable
        data={albums}
        columns={columns}
        loading={loading}
        onEdit={(r) => setEditing({ ...r })}
        extraActions={[{ label: 'Delete', icon: Trash2, variant: 'danger', onClick: handleDelete }]}
      />

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSave} className="bg-white rounded-xl max-w-xl w-full p-6 space-y-4 shadow-xl my-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{editing.id ? 'Edit Album' : 'New Album'}</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Album Title *</label>
                <input
                  type="text"
                  required
                  value={editing.title || ''}
                  onChange={(e) => {
                    const title = e.target.value;
                    const slug = !editing.id
                      ? title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
                      : editing.slug;
                    setEditing({ ...editing, title, slug });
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
            </div>
            <MediaField
              label="Album Cover"
              value={editing.coverId || ''}
              onChange={(id) => setEditing({ ...editing, coverId: id || undefined })}
            />
            <div className="space-y-2 border-t border-slate-200 pt-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Album Photos</label>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      items: [...(editing.items || []), { mediaId: '', caption: '' }],
                    })
                  }
                  className="text-xs text-blue-600 hover:underline"
                >
                  + Add Photo
                </button>
              </div>
              {(editing.items || []).map((photo, idx) => (
                <div key={idx} className="p-2 border border-slate-200 rounded-lg space-y-2">
                  <MediaField
                    label={`Photo ${idx + 1}`}
                    value={photo.mediaId || ''}
                    onChange={(id) => {
                      const next = [...(editing.items || [])];
                      next[idx] = { ...photo, mediaId: id || '' };
                      setEditing({ ...editing, items: next });
                    }}
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Caption"
                      value={photo.caption || ''}
                      onChange={(e) => {
                        const next = [...(editing.items || [])];
                        next[idx] = { ...photo, caption: e.target.value };
                        setEditing({ ...editing, items: next });
                      }}
                      className="flex-1 px-2.5 py-1 border border-slate-300 rounded text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          items: (editing.items || []).filter((_, i) => i !== idx),
                        })
                      }
                      className="text-xs text-red-600 px-2"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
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


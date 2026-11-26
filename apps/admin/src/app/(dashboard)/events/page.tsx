'use client';
// apps/admin/src/app/(dashboard)/events/page.tsx

import React, { useEffect, useState } from 'react';
import { apiRequest, ApiError } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { MediaField } from '@/components/media';
import { Plus, Trash2, X, Loader2 } from 'lucide-react';

interface EventItem {
  id: string;
  title: string;
  slug: string;
  type: string;
  isFree: boolean;
  startAt: string;
  mode: string;
  venue?: string;
  seatsLeft?: number | null;
  coverId?: string;
  status: string;
}

export default function EventsPage() {
  const [items, setItems] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<EventItem> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<EventItem[]>('/admin/collections/events');
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load events');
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
        await apiRequest(`/admin/collections/events/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
      } else {
        await apiRequest('/admin/collections/events', {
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

  const handleDelete = async (row: EventItem) => {
    if (!confirm(`Delete "${row.title}"?`)) return;
    await apiRequest(`/admin/collections/events/${row.id}`, { method: 'DELETE' });
    await load();
  };

  const columns: ColumnDef<EventItem>[] = [
    { key: 'title', header: 'Event / Workshop', isTitle: true },
    { key: 'type', header: 'Type' },
    {
      key: 'startAt',
      header: 'Date',
      render: (r) => new Date(r.startAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
    },
    { key: 'isFree', header: 'Free?', render: (r) => (r.isFree ? 'Free' : 'Paid') },
    { key: 'status', header: 'Status' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Events & Workshops</h1>
          <p className="text-sm text-slate-500">Free workshops, demo classes, and seminars.</p>
        </div>
        <button
          onClick={() =>
            setEditing({
              title: '',
              slug: '',
              type: 'WORKSHOP',
              isFree: true,
              startAt: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 16),
              mode: 'in-person',
              status: 'PUBLISHED',
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Add Event
        </button>
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

      <DataTable
        data={items}
        columns={columns}
        loading={loading}
        onEdit={(r) => setEditing({ ...r, startAt: r.startAt.slice(0, 16) })}
        extraActions={[{ label: 'Delete', icon: Trash2, variant: 'danger', onClick: handleDelete }]}
      />

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{editing.id ? 'Edit Event' : 'New Event'}</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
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
            <div className="grid grid-cols-2 gap-3">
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
                <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
                <select
                  value={editing.type || 'WORKSHOP'}
                  onChange={(e) => setEditing({ ...editing, type: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="WORKSHOP">WORKSHOP</option>
                  <option value="SEMINAR">SEMINAR</option>
                  <option value="HACKATHON">HACKATHON</option>
                  <option value="EVENT">EVENT</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Start Date & Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={editing.startAt || ''}
                  onChange={(e) => setEditing({ ...editing, startAt: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Seats Left</label>
                <input
                  type="number"
                  value={editing.seatsLeft ?? ''}
                  onChange={(e) => setEditing({ ...editing, seatsLeft: e.target.value ? Number(e.target.value) : null })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <MediaField
              label="Cover Image"
              value={editing.coverId || ''}
              onChange={(id) => setEditing({ ...editing, coverId: id || undefined })}
            />
            <label className="inline-flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(editing.isFree)}
                onChange={(e) => setEditing({ ...editing, isFree: e.target.checked })}
              />
              Free Event / Workshop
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


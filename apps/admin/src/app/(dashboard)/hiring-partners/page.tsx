'use client';
// apps/admin/src/app/(dashboard)/hiring-partners/page.tsx

import React, { useEffect, useState } from 'react';
import { apiRequest, ApiError } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { MediaField } from '@/components/media';
import { Plus, Trash2, X, Loader2 } from 'lucide-react';

interface PartnerItem {
  id: string;
  name: string;
  logoId?: string;
  url?: string;
  sortOrder: number;
}

export default function HiringPartnersPage() {
  const [items, setItems] = useState<PartnerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<PartnerItem> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<PartnerItem[]>('/admin/collections/hiring-partners');
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load hiring partners');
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
        await apiRequest(`/admin/collections/hiring-partners/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
      } else {
        await apiRequest('/admin/collections/hiring-partners', {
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

  const handleDelete = async (row: PartnerItem) => {
    if (!confirm(`Delete "${row.name}"?`)) return;
    await apiRequest(`/admin/collections/hiring-partners/${row.id}`, { method: 'DELETE' });
    await load();
  };

  const columns: ColumnDef<PartnerItem>[] = [
    { key: 'name', header: 'Company Name', isTitle: true },
    { key: 'url', header: 'Website', render: (r) => r.url || '—' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hiring Partners</h1>
          <p className="text-sm text-slate-500">Companies where CITC students get interviewed and placed.</p>
        </div>
        <button
          onClick={() => setEditing({ name: '', sortOrder: items.length })}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Add Partner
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
          <form onSubmit={handleSave} className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{editing.id ? 'Edit Partner' : 'New Partner'}</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Company Name *</label>
              <input
                type="text"
                required
                value={editing.name || ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Website URL</label>
              <input
                type="url"
                value={editing.url || ''}
                onChange={(e) => setEditing({ ...editing, url: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <MediaField
              label="Company Logo"
              value={editing.logoId || ''}
              onChange={(id) => setEditing({ ...editing, logoId: id || undefined })}
            />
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


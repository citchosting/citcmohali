'use client';
// apps/admin/src/app/(dashboard)/placements/page.tsx

import React, { useEffect, useState } from 'react';
import { apiRequest, ApiError } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { Plus, Trash2, X, Loader2 } from 'lucide-react';

interface PlacementStatItem {
  id: string;
  label: string;
  value: string;
  suffix?: string;
  asOfDate: string;
  note?: string;
  sortOrder: number;
}

export default function PlacementsPage() {
  const [items, setItems] = useState<PlacementStatItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<PlacementStatItem> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<PlacementStatItem[]>('/admin/collections/placement-stats');
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load placement stats');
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
        await apiRequest(`/admin/collections/placement-stats/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
      } else {
        await apiRequest('/admin/collections/placement-stats', {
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

  const handleDelete = async (row: PlacementStatItem) => {
    if (!confirm(`Delete "${row.label}"?`)) return;
    await apiRequest(`/admin/collections/placement-stats/${row.id}`, { method: 'DELETE' });
    await load();
  };

  const columns: ColumnDef<PlacementStatItem>[] = [
    { key: 'label', header: 'Metric Label', isTitle: true },
    { key: 'value', header: 'Value', render: (r) => `${r.value}${r.suffix || ''}` },
    {
      key: 'asOfDate',
      header: 'As of Date',
      render: (r) => new Date(r.asOfDate).toLocaleDateString('en-IN'),
    },
    { key: 'note', header: 'Note' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Placement Stats</h1>
          <p className="text-sm text-slate-500">Every placement figure requires an &ldquo;As of Date&rdquo; for transparency.</p>
        </div>
        <button
          onClick={() =>
            setEditing({
              label: '',
              value: '',
              suffix: '+',
              asOfDate: new Date().toISOString().slice(0, 10),
              sortOrder: items.length,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Add Stat
        </button>
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

      <DataTable
        data={items}
        columns={columns}
        loading={loading}
        onEdit={(r) => setEditing({ ...r, asOfDate: r.asOfDate.slice(0, 10) })}
        extraActions={[{ label: 'Delete', icon: Trash2, variant: 'danger', onClick: handleDelete }]}
      />

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{editing.id ? 'Edit Placement Stat' : 'New Placement Stat'}</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Label *</label>
              <input
                type="text"
                required
                value={editing.label || ''}
                onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                placeholder="Students Placed"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Value *</label>
                <input
                  type="text"
                  required
                  value={editing.value || ''}
                  onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                  placeholder="312"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Suffix</label>
                <input
                  type="text"
                  value={editing.suffix || ''}
                  onChange={(e) => setEditing({ ...editing, suffix: e.target.value })}
                  placeholder="+"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">As of Date *</label>
              <input
                type="date"
                required
                value={editing.asOfDate || ''}
                onChange={(e) => setEditing({ ...editing, asOfDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Note</label>
              <input
                type="text"
                value={editing.note || ''}
                onChange={(e) => setEditing({ ...editing, note: e.target.value })}
                placeholder="students placed since 2023"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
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


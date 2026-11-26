'use client';
// apps/admin/src/app/(dashboard)/team/page.tsx

import React, { useEffect, useState } from 'react';
import { apiRequest, ApiError } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { MediaField } from '@/components/media';
import { Plus, Trash2, X, Loader2 } from 'lucide-react';

type TeamKind = 'TRAINER' | 'CENTRE_HEAD' | 'STAFF';

interface TeamItem {
  id: string;
  name: string;
  slug: string;
  designation: string;
  department?: string;
  kind?: TeamKind;
  photoId?: string;
  experienceYears?: number;
  specialisations?: string[];
  companiesWorkedAt?: string[];
  linkedinUrl?: string;
  status?: string;
  sortOrder: number;
}

const KIND_TABS: { key: 'ALL' | TeamKind; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'TRAINER', label: 'Trainers' },
  { key: 'CENTRE_HEAD', label: 'Centre Head' },
  { key: 'STAFF', label: 'Staff' },
];

export default function TeamAdminPage() {
  const [team, setTeam] = useState<TeamItem[]>([]);
  const [kindTab, setKindTab] = useState<'ALL' | TeamKind>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<Partial<TeamItem> | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchTeam = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<TeamItem[]>('/admin/team');
      setTeam(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Failed to load team');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeam();
  }, []);

  const filtered = kindTab === 'ALL' ? team : team.filter((m) => (m.kind || 'STAFF') === kindTab);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSaving(true);
    setError(null);
    try {
      if (editingItem.id) {
        await apiRequest(`/admin/team/${editingItem.id}`, {
          method: 'PUT',
          body: JSON.stringify(editingItem),
        });
      } else {
        await apiRequest('/admin/team', {
          method: 'POST',
          body: JSON.stringify(editingItem),
        });
      }
      setEditingItem(null);
      await fetchTeam();
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: TeamItem) => {
    if (!confirm(`Delete "${row.name}"?`)) return;
    await apiRequest(`/admin/team/${row.id}`, { method: 'DELETE' });
    await fetchTeam();
  };

  const columns: ColumnDef<TeamItem>[] = [
    { key: 'name', header: 'Name', isTitle: true },
    { key: 'designation', header: 'Designation' },
    {
      key: 'kind',
      header: 'Kind',
      render: (r) => (
        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
          {r.kind || 'STAFF'}
        </span>
      ),
    },
    {
      key: 'experienceYears',
      header: 'Experience',
      render: (r) => (r.experienceYears ? `${r.experienceYears} yrs` : '—'),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Trainers & Team</h1>
          <p className="text-sm text-slate-500">Manage trainers, Centre Head, and staff profiles.</p>
        </div>
        <button
          onClick={() =>
            setEditingItem({
              name: '',
              slug: '',
              designation: '',
              kind: kindTab === 'ALL' ? 'TRAINER' : kindTab,
              status: 'PUBLISHED',
              sortOrder: team.length,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm"
        >
          <Plus className="w-4 h-4" /> Add Member
        </button>
      </div>

      {/* Kind Tabs */}
      <div className="flex gap-1 border-b border-slate-200 pb-2">
        {KIND_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setKindTab(t.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              kindTab === t.key ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      <DataTable
        data={filtered}
        columns={columns}
        loading={loading}
        onEdit={(r) => setEditingItem({ ...r })}
        extraActions={[{ label: 'Delete', icon: Trash2, variant: 'danger', onClick: handleDelete }]}
      />

      {editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSave} className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl my-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{editingItem.id ? 'Edit Member' : 'Add Member'}</h2>
              <button type="button" onClick={() => setEditingItem(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={editingItem.name || ''}
                  onChange={(e) => {
                    const name = e.target.value;
                    const slug = !editingItem.id
                      ? name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
                      : editingItem.slug;
                    setEditingItem({ ...editingItem, name, slug });
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Kind</label>
                <select
                  value={editingItem.kind || 'TRAINER'}
                  onChange={(e) => setEditingItem({ ...editingItem, kind: e.target.value as TeamKind })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="TRAINER">Trainer</option>
                  <option value="CENTRE_HEAD">Centre Head</option>
                  <option value="STAFF">Staff</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Designation *</label>
                <input
                  type="text"
                  required
                  value={editingItem.designation || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, designation: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Experience (Years)</label>
                <input
                  type="number"
                  value={editingItem.experienceYears ?? ''}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      experienceYears: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Specialisations (comma-separated)</label>
              <input
                type="text"
                value={(editingItem.specialisations || []).join(', ')}
                onChange={(e) =>
                  setEditingItem({
                    ...editingItem,
                    specialisations: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                placeholder="React, Node.js, Python"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <MediaField
              label="Photo"
              value={editingItem.photoId || ''}
              onChange={(id) => setEditingItem({ ...editingItem, photoId: id || undefined })}
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingItem(null)} className="px-4 py-2 text-sm text-slate-600">
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save Member
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

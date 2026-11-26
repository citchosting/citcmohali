'use client';
// apps/admin/src/app/(dashboard)/leads/page.tsx

import React, { useEffect, useState } from 'react';
import { apiRequest, ApiError } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { Phone, MessageCircle, Download, X, Loader2 } from 'lucide-react';

const STATUSES = [
  'NEW',
  'CALLED',
  'COUNSELLING_BOOKED',
  'VISITED',
  'ENROLLED',
  'NOT_INTERESTED',
  'NOT_REACHABLE',
] as const;

interface LeadItem {
  id: string;
  name: string;
  mobile: string;
  courseInterest?: string;
  source: string;
  status: string;
  followUpDate?: string;
  createdAt: string;
}

export default function CounsellingLeadsPage() {
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<LeadItem | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter) qs.set('status', statusFilter);
      if (search) qs.set('search', search);
      const data = await apiRequest<LeadItem[]>(`/admin/collections/counselling-leads?${qs.toString()}`);
      setLeads(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load leads');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await apiRequest(`/admin/collections/counselling-leads/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: editing.status,
          followUpDate: editing.followUpDate || null,
        }),
      });
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const headers = ['Date', 'Name', 'Mobile', 'Course Interest', 'Source', 'Status'];
    const rows = leads.map((l) => [
      new Date(l.createdAt).toISOString(),
      `"${l.name.replace(/"/g, '""')}"`,
      l.mobile,
      `"${(l.courseInterest || '').replace(/"/g, '""')}"`,
      l.source,
      l.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `counselling-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns: ColumnDef<LeadItem>[] = [
    {
      key: 'createdAt',
      header: 'Date',
      render: (r) => new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    },
    { key: 'name', header: 'Name', isTitle: true },
    {
      key: 'mobile',
      header: 'Mobile',
      render: (r) => (
        <div className="flex items-center gap-2">
          <a href={`tel:+91${r.mobile}`} className="text-blue-600 hover:underline inline-flex items-center gap-1">
            <Phone className="w-3.5 h-3.5" /> {r.mobile}
          </a>
          <a
            href={`https://wa.me/91${r.mobile}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-600 hover:text-emerald-700"
            title="WhatsApp"
          >
            <MessageCircle className="w-3.5 h-3.5" />
          </a>
        </div>
      ),
    },
    { key: 'courseInterest', header: 'Course', render: (r) => r.courseInterest || 'Not sure yet' },
    { key: 'source', header: 'Source' },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">{r.status}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Counselling Leads</h1>
          <p className="text-sm text-slate-500">Track inquiries from all 8+ website sources through enrollment.</p>
        </div>
        <button
          onClick={exportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 bg-white rounded-lg text-sm font-medium hover:bg-slate-50"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Search name or mobile..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load()}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        />
        <button onClick={load} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium">
          Filter
        </button>
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

      <DataTable data={leads} columns={columns} loading={loading} onEdit={(r) => setEditing({ ...r })} />

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Update Lead: {editing.name}</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Pipeline Status</label>
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Follow-up Date</label>
              <input
                type="date"
                value={editing.followUpDate ? editing.followUpDate.slice(0, 10) : ''}
                onChange={(e) => setEditing({ ...editing, followUpDate: e.target.value || undefined })}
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
                {saving && <Loader2 className="w-4 h-4 animate-spin" />} Update
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}


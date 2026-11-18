'use client';
// apps/admin/src/app/(dashboard)/submissions/page.tsx

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest } from '@/lib/api';
import {
  Inbox,
  Search,
  Filter,
  Download,
  Trash2,
  Eye,
  CheckCircle,
  AlertTriangle,
  Clock,
  ExternalLink,
  Loader2,
  X,
  FileSpreadsheet,
  Pencil,
  Save,
} from 'lucide-react';
import { DataTable, ColumnDef, ExtraAction } from '@/components/ui/data-table';

interface SubmissionItem {
  id: string;
  formId: string;
  status: string;
  data: Record<string, unknown>;
  notes?: string | null;
  files: string[];
  ip?: string;
  userAgent?: string;
  sourceUrl?: string;
  createdAt: string;
  form: { id: string; name: string; key: string };
}

export default function SubmissionsInboxPage() {
  const { activeSite } = useAuth();
  const siteId = activeSite?.siteId;

  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedSub, setSelectedSub] = useState<SubmissionItem | null>(null);
  const [editingNotes, setEditingNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    if (siteId) {
      loadSubmissions();
    }
  }, [siteId, statusFilter]);

  async function loadSubmissions() {
    setLoading(true);
    try {
      let url = `/admin/submissions?`;
      if (statusFilter) url += `status=${statusFilter}&`;
      if (search) url += `search=${encodeURIComponent(search)}&`;

      const json = await apiRequest<any>(url, { siteId });
      setSubmissions(json?.items || json || []);
    } catch (err) {
      console.error('Failed to load submissions:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(id: string, newStatus: string, notes?: string) {
    try {
      await apiRequest(`/admin/submissions/${id}/status`, {
        method: 'PATCH',
        siteId,
        body: { status: newStatus, ...(notes !== undefined ? { notes } : {}) },
      });
      setSubmissions(
        submissions.map((s) =>
          s.id === id ? { ...s, status: newStatus, ...(notes !== undefined ? { notes } : {}) } : s,
        ),
      );
      if (selectedSub?.id === id) {
        setSelectedSub({ ...selectedSub, status: newStatus, ...(notes !== undefined ? { notes } : {}) });
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function handleSaveNotes() {
    if (!selectedSub) return;
    setSavingNotes(true);
    try {
      await handleStatusChange(selectedSub.id, selectedSub.status, editingNotes);
    } finally {
      setSavingNotes(false);
    }
  }

  const handleOpenEdit = (sub: SubmissionItem) => {
    setSelectedSub(sub);
    setEditingNotes(typeof sub.notes === 'string' ? sub.notes : '');
  };

  async function handleDelete(sub: SubmissionItem) {
    if (!confirm('Are you sure you want to delete this submission?')) return;
    try {
      await apiRequest(`/admin/submissions/${sub.id}`, {
        method: 'DELETE',
        siteId,
      });
      setSubmissions(submissions.filter((s) => s.id !== sub.id));
      if (selectedSub?.id === sub.id) setSelectedSub(null);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleExportCsv() {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
      const token = typeof window !== 'undefined' ? localStorage.getItem('citc_access_token') : null;
      const res = await fetch(`${apiUrl}/admin/submissions/export.csv`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(siteId ? { 'X-Site-Id': siteId } : {}),
        },
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `submissions-${siteId || 'export'}-${Date.now()}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch (err) {
      console.error('CSV export failed:', err);
      alert('Failed to download CSV');
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'NEW':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'CONTACTED':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'QUALIFIED':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'CLOSED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'SPAM':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const columns: ColumnDef<SubmissionItem>[] = [
    {
      key: 'submitter',
      header: 'Submitter',
      isTitle: true,
      render: (sub) => {
        const data = sub.data || {};
        const submitterName = String(data.name || data.fullName || 'Anonymous');
        const submitterEmail = String(data.email || data.workEmail || '');
        return (
          <div>
            <div className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
              {submitterName}
            </div>
            {submitterEmail && <div className="text-slate-400 font-mono text-[11px]">{submitterEmail}</div>}
          </div>
        );
      },
    },
    {
      key: 'form',
      header: 'Form Source',
      render: (sub) => (
        <span className="font-semibold text-slate-700">{sub.form?.name || 'Inquiry Form'}</span>
      ),
    },
    {
      key: 'details',
      header: 'Preview Details',
      className: 'max-w-xs',
      render: (sub) => {
        const data = sub.data || {};
        return (
          <span className="text-slate-600 truncate block">
            {String(data.message || data.details || data.service || '—')}
          </span>
        );
      },
    },
    {
      key: 'createdAt',
      header: 'Date',
      render: (sub) => (
        <span className="text-slate-500 whitespace-nowrap">
          {new Date(sub.createdAt).toLocaleDateString()} {new Date(sub.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (sub) => (
        <select
          value={sub.status}
          onChange={(e) => handleStatusChange(sub.id, e.target.value)}
          onClick={(e) => e.stopPropagation()}
          className={`text-[11px] font-bold px-2 py-1 rounded-md border ${getStatusBadge(sub.status)} focus:outline-none`}
        >
          <option value="NEW">NEW</option>
          <option value="CONTACTED">CONTACTED</option>
          <option value="QUALIFIED">QUALIFIED</option>
          <option value="CLOSED">CLOSED</option>
          <option value="SPAM">SPAM</option>
        </select>
      ),
    },
  ];

  const extraActions: ExtraAction<SubmissionItem>[] = [
    {
      label: 'Delete',
      icon: Trash2,
      variant: 'danger',
      onClick: handleDelete,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Inbox className="w-6 h-6 text-blue-600" />
            <span>Submissions Inbox</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review inbound inquiries, project requests, and manage lead response states.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-xs"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {['', 'NEW', 'CONTACTED', 'QUALIFIED', 'CLOSED', 'SPAM'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === st
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 bg-white border border-slate-200'
            }`}
          >
            {st || 'All Submissions'}
          </button>
        ))}
      </div>

      <DataTable
        data={submissions}
        columns={columns}
        loading={loading}
        onEdit={handleOpenEdit}
        editLabel="Review"
        extraActions={extraActions}
        emptyMessage="No submissions found. Inbound leads and form submissions will appear here."
        searchable
        onSearch={(q) => {
          setSearch(q);
          loadSubmissions();
        }}
      />

      {/* Submission Detail Modal */}
      {selectedSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {selectedSub.form?.name || 'Inquiry'} Submission
                </h3>
                <span className="text-xs text-slate-400 font-mono">ID: {selectedSub.id}</span>
              </div>
              <button
                onClick={() => setSelectedSub(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Field Data Table */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Submitted Data</h4>
              <div className="border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-100 text-xs">
                {Object.entries(selectedSub.data || {}).map(([key, val]) => (
                  <div key={key} className="grid grid-cols-3 p-2.5">
                    <span className="font-semibold text-slate-600">{key}</span>
                    <span className="col-span-2 text-slate-900 break-words">
                      {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Internal Notes */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Internal Review Notes
              </label>
              <textarea
                rows={3}
                value={editingNotes}
                onChange={(e) => setEditingNotes(e.target.value)}
                placeholder="Add notes about this lead (e.g. called on Tuesday, scheduled demo...)"
                className="w-full p-2.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
              <button
                type="button"
                onClick={handleSaveNotes}
                disabled={savingNotes}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingNotes ? 'Saving...' : 'Save Notes'}</span>
              </button>
            </div>

            {/* Metadata */}
            <div className="text-[11px] text-slate-500 space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-100">
              <div><strong>Submitted At:</strong> {new Date(selectedSub.createdAt).toUTCString()}</div>
              {selectedSub.ip && <div><strong>IP Address:</strong> {selectedSub.ip}</div>}
              {selectedSub.sourceUrl && <div><strong>Source URL:</strong> {selectedSub.sourceUrl}</div>}
              {selectedSub.userAgent && <div className="truncate"><strong>User Agent:</strong> {selectedSub.userAgent}</div>}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Status:</span>
                <select
                  value={selectedSub.status}
                  onChange={(e) => handleStatusChange(selectedSub.id, e.target.value, editingNotes)}
                  className={`text-xs font-bold px-2 py-1 rounded-md border ${getStatusBadge(selectedSub.status)}`}
                >
                  <option value="NEW">NEW</option>
                  <option value="CONTACTED">CONTACTED</option>
                  <option value="QUALIFIED">QUALIFIED</option>
                  <option value="CLOSED">CLOSED</option>
                  <option value="SPAM">SPAM</option>
                </select>
              </div>
              <button
                onClick={() => setSelectedSub(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

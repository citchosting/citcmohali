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
} from 'lucide-react';

interface SubmissionItem {
  id: string;
  formId: string;
  status: string;
  data: Record<string, unknown>;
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

  async function handleStatusChange(id: string, newStatus: string) {
    try {
      await apiRequest(`/admin/submissions/${id}/status`, {
        method: 'PATCH',
        siteId,
        body: { status: newStatus },
      });
      setSubmissions(submissions.map((s) => (s.id === id ? { ...s, status: newStatus } : s)));
      if (selectedSub?.id === id) {
        setSelectedSub({ ...selectedSub, status: newStatus });
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this submission?')) return;
    try {
      await apiRequest(`/admin/submissions/${id}`, {
        method: 'DELETE',
        siteId,
      });
      setSubmissions(submissions.filter((s) => s.id !== id));
      if (selectedSub?.id === id) setSelectedSub(null);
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
            Review incoming leads, manage qualification status, and export CSV reports.
          </p>
        </div>
        <button
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 text-slate-700 font-semibold text-sm rounded-lg hover:bg-slate-50 shadow-sm transition-all"
        >
          <Download className="w-4 h-4 text-slate-600" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadSubmissions()}
            placeholder="Search by name, email, company..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Statuses</option>
            <option value="NEW">New</option>
            <option value="CONTACTED">Contacted</option>
            <option value="QUALIFIED">Qualified</option>
            <option value="CLOSED">Closed</option>
            <option value="SPAM">Spam</option>
          </select>
        </div>
      </div>

      {/* Submissions Table */}
      {loading ? (
        <div className="flex items-center justify-center p-12 bg-white rounded-xl border border-slate-200">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        </div>
      ) : submissions.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-slate-200 p-8 space-y-2">
          <Inbox className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">No submissions found</h3>
          <p className="text-xs text-slate-500">Inbound leads and form submissions will appear here.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Form</th>
                  <th className="py-3 px-4">Submitter</th>
                  <th className="py-3 px-4">Preview Details</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.map((sub) => {
                  const data = sub.data || {};
                  const submitterName = String(data.name || data.fullName || 'Anonymous');
                  const submitterEmail = String(data.email || data.workEmail || '');
                  return (
                    <tr key={sub.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {sub.form?.name || 'Form'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-800">{submitterName}</div>
                        {submitterEmail && <div className="text-slate-400 font-mono text-[11px]">{submitterEmail}</div>}
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                        {String(data.message || data.details || data.service || '—')}
                      </td>
                      <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                        {new Date(sub.createdAt).toLocaleDateString()} {new Date(sub.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          value={sub.status}
                          onChange={(e) => handleStatusChange(sub.id, e.target.value)}
                          className={`text-[11px] font-bold px-2 py-1 rounded-md border ${getStatusBadge(sub.status)} focus:outline-none`}
                        >
                          <option value="NEW">NEW</option>
                          <option value="CONTACTED">CONTACTED</option>
                          <option value="QUALIFIED">QUALIFIED</option>
                          <option value="CLOSED">CLOSED</option>
                          <option value="SPAM">SPAM</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                        <button
                          onClick={() => setSelectedSub(sub)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(sub.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Submission Detail Modal */}
      {selectedSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-2xl p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {selectedSub.form?.name} Submission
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
                    <span className="col-span-2 text-slate-900 word-break">
                      {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Metadata */}
            <div className="text-[11px] text-slate-500 space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-100">
              <div><strong>Submitted At:</strong> {new Date(selectedSub.createdAt).toUTCString()}</div>
              {selectedSub.ip && <div><strong>IP Address:</strong> {selectedSub.ip}</div>}
              {selectedSub.sourceUrl && <div><strong>Source URL:</strong> {selectedSub.sourceUrl}</div>}
              {selectedSub.userAgent && <div className="truncate"><strong>User Agent:</strong> {selectedSub.userAgent}</div>}
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Status:</span>
                <select
                  value={selectedSub.status}
                  onChange={(e) => handleStatusChange(selectedSub.id, e.target.value)}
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

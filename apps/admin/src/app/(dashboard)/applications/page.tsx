'use client';
// apps/admin/src/app/(dashboard)/applications/page.tsx

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest } from '@/lib/api';
import {
  UserCheck,
  Search,
  Filter,
  FileText,
  Download,
  Mail,
  Phone,
  Briefcase,
  Calendar,
  Loader2,
  X,
  CheckCircle2,
  AlertCircle,
  Eye,
  Pencil,
  Save,
} from 'lucide-react';
import { DataTable, ColumnDef, ExtraAction } from '@/components/ui/data-table';

interface ApplicationItem {
  id: string;
  name: string;
  email: string;
  phone?: string;
  coverLetter?: string;
  data?: { experience?: string; notes?: string };
  resumeMediaId: string;
  status: string;
  createdAt: string;
  job: { id: string; title: string; slug: string; department: string };
}

export default function ApplicationsPage() {
  const { activeSite } = useAuth();
  const siteId = activeSite?.siteId;

  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedApp, setSelectedApp] = useState<ApplicationItem | null>(null);
  const [editingNotes, setEditingNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    if (siteId) {
      loadApplications();
    }
  }, [siteId, statusFilter]);

  async function loadApplications() {
    setLoading(true);
    try {
      let url = `/admin/applications?`;
      if (statusFilter) url += `status=${statusFilter}&`;
      if (search) url += `search=${encodeURIComponent(search)}&`;

      const data = await apiRequest<ApplicationItem[]>(url, { siteId });
      setApplications(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load job applications:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(id: string, newStatus: string, notes?: string) {
    try {
      await apiRequest(`/admin/applications/${id}/status`, {
        method: 'PATCH',
        siteId,
        body: { status: newStatus, ...(notes !== undefined ? { notes } : {}) },
      });
      setApplications(
        applications.map((a) =>
          a.id === id
            ? {
                ...a,
                status: newStatus,
                data: { ...(a.data || {}), ...(notes !== undefined ? { notes } : {}) },
              }
            : a,
        ),
      );
      if (selectedApp?.id === id) {
        setSelectedApp({
          ...selectedApp,
          status: newStatus,
          data: { ...(selectedApp.data || {}), ...(notes !== undefined ? { notes } : {}) },
        });
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function handleSaveNotes() {
    if (!selectedApp) return;
    setSavingNotes(true);
    try {
      await handleStatusChange(selectedApp.id, selectedApp.status, editingNotes);
    } finally {
      setSavingNotes(false);
    }
  }

  const handleOpenReview = (app: ApplicationItem) => {
    setSelectedApp(app);
    setEditingNotes(app.data?.notes || '');
  };

  async function handleDownloadResume(applicationId: string, candidateName: string) {
    setDownloadingId(applicationId);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
      const token = typeof window !== 'undefined' ? localStorage.getItem('citc_access_token') : null;
      const res = await fetch(`${apiUrl}/admin/applications/${applicationId}/resume`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(siteId ? { 'X-Site-Id': siteId } : {}),
        },
      });
      if (res.status === 403 || res.status === 401) {
        alert('Access Denied: You do not have HR permission to download candidate resumes.');
        return;
      }
      if (!res.ok) {
        alert('Resume document not found.');
        return;
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${candidateName.replace(/\s+/g, '-')}-Resume.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      console.error('Download resume error:', err);
      alert('Error downloading resume');
    } finally {
      setDownloadingId(null);
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'NEW':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'SHORTLISTED':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'INTERVIEW':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'OFFERED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'REJECTED':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const columns: ColumnDef<ApplicationItem>[] = [
    {
      key: 'name',
      header: 'Candidate',
      isTitle: true,
      render: (app) => (
        <div>
          <div className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
            {app.name}
          </div>
          <div className="text-slate-400 font-mono text-[11px]">{app.email}</div>
        </div>
      ),
    },
    {
      key: 'job',
      header: 'Role / Department',
      render: (app) => (
        <div>
          <div className="font-semibold text-slate-800">{app.job?.title || 'Open Position'}</div>
          <div className="text-slate-400 text-[11px]">{app.job?.department}</div>
        </div>
      ),
    },
    {
      key: 'experience',
      header: 'Experience',
      render: (app) => <span className="text-slate-600">{app.data?.experience || '—'}</span>,
    },
    {
      key: 'createdAt',
      header: 'Applied Date',
      render: (app) => (
        <span className="text-slate-500 whitespace-nowrap">
          {new Date(app.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Pipeline Status',
      render: (app) => (
        <select
          value={app.status}
          onChange={(e) => handleStatusChange(app.id, e.target.value)}
          onClick={(e) => e.stopPropagation()}
          className={`text-[11px] font-bold px-2 py-1 rounded-md border ${getStatusBadge(app.status)} focus:outline-none`}
        >
          <option value="NEW">NEW</option>
          <option value="SHORTLISTED">SHORTLISTED</option>
          <option value="INTERVIEW">INTERVIEW</option>
          <option value="OFFERED">OFFERED</option>
          <option value="REJECTED">REJECTED</option>
        </select>
      ),
    },
  ];

  const extraActions: ExtraAction<ApplicationItem>[] = [
    {
      label: 'Download Resume',
      icon: Download,
      onClick: (app) => handleDownloadResume(app.id, app.name),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-blue-600" />
            <span>HR Applicant Pipeline</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review candidates, evaluate private resumes, and manage recruitment pipeline stages.
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {['', 'NEW', 'SHORTLISTED', 'INTERVIEW', 'OFFERED', 'REJECTED'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === st
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 bg-white border border-slate-200'
            }`}
          >
            {st || 'All Candidates'}
          </button>
        ))}
      </div>

      <DataTable
        data={applications}
        columns={columns}
        loading={loading}
        onEdit={handleOpenReview}
        editLabel="Review"
        extraActions={extraActions}
        emptyMessage="No applications found. Candidate applications will appear here."
        searchable
        onSearch={(q) => {
          setSearch(q);
          loadApplications();
        }}
      />

      {/* Candidate Detail Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedApp.name}</h3>
                <span className="text-xs text-slate-500">{selectedApp.job?.title}</span>
              </div>
              <button
                onClick={() => setSelectedApp(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-2 text-slate-600">
                <Mail className="w-4 h-4 text-slate-400" />
                <a href={`mailto:${selectedApp.email}`} className="text-blue-600 hover:underline">
                  {selectedApp.email}
                </a>
              </div>
              {selectedApp.phone && (
                <div className="flex items-center gap-2 text-slate-600">
                  <Phone className="w-4 h-4 text-slate-400" />
                  <span>{selectedApp.phone}</span>
                </div>
              )}
              <div className="flex items-center gap-2 text-slate-600">
                <Briefcase className="w-4 h-4 text-slate-400" />
                <span>Department: {selectedApp.job?.department}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>Applied: {new Date(selectedApp.createdAt).toLocaleDateString()}</span>
              </div>
            </div>

            {selectedApp.coverLetter && (
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Cover Letter</span>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
                  {selectedApp.coverLetter}
                </div>
              </div>
            )}

            {/* Internal HR Notes */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Internal HR Review Notes
              </label>
              <textarea
                rows={3}
                value={editingNotes}
                onChange={(e) => setEditingNotes(e.target.value)}
                placeholder="Candidate feedback, interview scorecard, next steps..."
                className="w-full p-2.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
              <button
                type="button"
                onClick={handleSaveNotes}
                disabled={savingNotes}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingNotes ? 'Saving...' : 'Save HR Notes'}</span>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <button
                onClick={() => handleDownloadResume(selectedApp.id, selectedApp.name)}
                disabled={downloadingId === selectedApp.id}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-xs"
              >
                {downloadingId === selectedApp.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>Download Resume PDF</span>
              </button>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Status:</span>
                <select
                  value={selectedApp.status}
                  onChange={(e) => handleStatusChange(selectedApp.id, e.target.value, editingNotes)}
                  className={`text-xs font-bold px-2 py-1 rounded-md border ${getStatusBadge(selectedApp.status)}`}
                >
                  <option value="NEW">NEW</option>
                  <option value="SHORTLISTED">SHORTLISTED</option>
                  <option value="INTERVIEW">INTERVIEW</option>
                  <option value="OFFERED">OFFERED</option>
                  <option value="REJECTED">REJECTED</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

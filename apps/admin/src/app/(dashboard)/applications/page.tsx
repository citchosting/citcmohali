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
} from 'lucide-react';

interface ApplicationItem {
  id: string;
  name: string;
  email: string;
  phone?: string;
  coverLetter?: string;
  data?: { experience?: string };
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

  async function handleStatusChange(id: string, newStatus: string) {
    try {
      await apiRequest(`/admin/applications/${id}/status`, {
        method: 'PATCH',
        siteId,
        body: { status: newStatus },
      });
      setApplications(applications.map((a) => (a.id === id ? { ...a, status: newStatus } : a)));
      if (selectedApp?.id === id) {
        setSelectedApp({ ...selectedApp, status: newStatus });
      }
    } catch (err) {
      console.error(err);
    }
  }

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

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadApplications()}
            placeholder="Search candidates by name, email, role..."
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
            <option value="">All Pipeline Stages</option>
            <option value="NEW">New</option>
            <option value="SHORTLISTED">Shortlisted</option>
            <option value="INTERVIEW">Interview</option>
            <option value="OFFERED">Offered</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      {/* Applications Table */}
      {loading ? (
        <div className="flex items-center justify-center p-12 bg-white rounded-xl border border-slate-200">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        </div>
      ) : applications.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-slate-200 p-8 space-y-2">
          <UserCheck className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">No applications received yet</h3>
          <p className="text-xs text-slate-500">Candidate resumes submitted through career pages will appear here.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Role / Department</th>
                  <th className="py-3 px-4">Experience</th>
                  <th className="py-3 px-4">Applied Date</th>
                  <th className="py-3 px-4">Pipeline Status</th>
                  <th className="py-3 px-4 text-right">Resume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{app.name}</div>
                      <div className="text-slate-400 font-mono text-[11px]">{app.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{app.job?.title || 'Open Position'}</div>
                      <div className="text-slate-400 text-[11px]">{app.job?.department}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {app.data?.experience || '—'}
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(app.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                        className={`text-[11px] font-bold px-2 py-1 rounded-md border ${getStatusBadge(app.status)} focus:outline-none`}
                      >
                        <option value="NEW">NEW</option>
                        <option value="SHORTLISTED">SHORTLISTED</option>
                        <option value="INTERVIEW">INTERVIEW</option>
                        <option value="OFFERED">OFFERED</option>
                        <option value="REJECTED">REJECTED</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => setSelectedApp(app)}
                        className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded"
                        title="View Application Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDownloadResume(app.id, app.name)}
                        disabled={downloadingId === app.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors disabled:opacity-50"
                        title="Download Resume PDF"
                      >
                        {downloadingId === app.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Download className="w-3 h-3" />
                        )}
                        <span>Resume</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Candidate Detail Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 space-y-5">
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
              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div><strong>Email:</strong> {selectedApp.email}</div>
                <div><strong>Phone:</strong> {selectedApp.phone || 'N/A'}</div>
                <div><strong>Department:</strong> {selectedApp.job?.department || 'N/A'}</div>
                <div><strong>Applied:</strong> {new Date(selectedApp.createdAt).toLocaleDateString()}</div>
              </div>

              {selectedApp.coverLetter && (
                <div className="space-y-1">
                  <h4 className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">Cover Letter / Note</h4>
                  <p className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-700 whitespace-pre-line leading-relaxed">
                    {selectedApp.coverLetter}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <button
                onClick={() => handleDownloadResume(selectedApp.id, selectedApp.name)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Resume</span>
              </button>
              <button
                onClick={() => setSelectedApp(null)}
                className="px-4 py-1.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200"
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

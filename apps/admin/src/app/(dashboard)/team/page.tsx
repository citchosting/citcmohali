'use client';
// apps/admin/src/app/(dashboard)/team/page.tsx

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest, ApiError } from '@/lib/api';
import { Users, Plus, Edit3, Trash2, Search, X, Save, Loader2, Shield } from 'lucide-react';

interface TeamItem {
  id: string;
  name: string;
  slug: string;
  designation: string;
  department?: string;
  sortOrder: number;
}

export default function TeamAdminPage() {
  const { activeSite } = useAuth();
  const siteId = activeSite?.siteId;

  const [team, setTeam] = useState<TeamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingItem, setEditingItem] = useState<TeamItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchTeam = async () => {
    if (!siteId) return;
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
  }, [siteId]);

  const handleOpenNew = () => {
    setEditingItem({
      id: '',
      name: '',
      slug: '',
      designation: '',
      department: 'Engineering',
      sortOrder: team.length,
    });
    setIsNew(true);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !siteId) return;
    setSaving(true);
    try {
      await apiRequest('/admin/team', {
        method: 'POST',
        body: JSON.stringify(editingItem),
      });
      setModalOpen(false);
      await fetchTeam();
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Team Members & Leadership</h1>
          <p className="text-xs text-slate-500">Manage leadership profiles, bios, and team department structures.</p>
        </div>
        <button
          onClick={handleOpenNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Member</span>
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Loading team...</div>
        ) : team.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">No team members found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Member Name</th>
                  <th className="py-3 px-4">Designation</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {team.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center">
                          {m.name[0]}
                        </div>
                        <span>{m.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{m.designation}</td>
                    <td className="py-3 px-4 text-slate-500">{m.department || 'Executive'}</td>
                    <td className="py-3 px-4 text-slate-500 font-mono">{m.sortOrder}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-base font-bold text-slate-900">Add Team Member</h2>
              <button onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={editingItem.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    const slug = name.toLowerCase().replace(/[^\w-]+/g, '-');
                    setEditingItem({ ...editingItem, name, slug });
                  }}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  placeholder="e.g. Vikram Malhotra"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Designation *</label>
                <input
                  type="text"
                  required
                  value={editingItem.designation}
                  onChange={(e) => setEditingItem({ ...editingItem, designation: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  placeholder="e.g. Chief Technology Officer"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                <input
                  type="text"
                  value={editingItem.department}
                  onChange={(e) => setEditingItem({ ...editingItem, department: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  placeholder="e.g. Executive / Engineering"
                />
              </div>
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg text-xs font-semibold text-slate-700">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 disabled:opacity-50">Save Member</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


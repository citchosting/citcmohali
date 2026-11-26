'use client';
// apps/admin/src/app/(dashboard)/batches/page.tsx

import React, { useEffect, useState } from 'react';
import { apiRequest, ApiError } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { Plus, Trash2, X, Loader2 } from 'lucide-react';

interface CourseOption {
  id: string;
  title: string;
}

interface BatchItem {
  id: string;
  courseId: string;
  course?: { title: string };
  startDate: string;
  timing: string;
  mode: string;
  seatsTotal: number;
  seatsLeft: number;
  status: string;
  isWeekend: boolean;
}

export default function BatchesPage() {
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<BatchItem> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [bData, cData] = await Promise.all([
        apiRequest<BatchItem[]>('/admin/collections/batches'),
        apiRequest<CourseOption[]>('/admin/collections/courses'),
      ]);
      setBatches(Array.isArray(bData) ? bData : []);
      setCourses(Array.isArray(cData) ? cData : []);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load batches');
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
        await apiRequest(`/admin/collections/batches/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
      } else {
        await apiRequest('/admin/collections/batches', {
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

  const handleDelete = async (row: BatchItem) => {
    if (!confirm('Delete this batch?')) return;
    await apiRequest(`/admin/collections/batches/${row.id}`, { method: 'DELETE' });
    await load();
  };

  const columns: ColumnDef<BatchItem>[] = [
    { key: 'course', header: 'Course', isTitle: true, render: (r) => r.course?.title || r.courseId },
    {
      key: 'startDate',
      header: 'Start Date',
      render: (r) => new Date(r.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
    },
    { key: 'timing', header: 'Timing' },
    {
      key: 'seats',
      header: 'Seats Left',
      render: (r) => `${r.seatsLeft} / ${r.seatsTotal}`,
    },
    { key: 'status', header: 'Status' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Upcoming Batches</h1>
          <p className="text-sm text-slate-500">Manage batch schedules, timings, and available seats.</p>
        </div>
        <button
          onClick={() =>
            setEditing({
              courseId: courses[0]?.id || '',
              startDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
              timing: 'Mon–Fri 7–9 PM',
              mode: 'classroom',
              seatsTotal: 20,
              seatsLeft: 8,
              status: 'OPEN',
              isWeekend: false,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Add Batch
        </button>
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

      <DataTable
        data={batches}
        columns={columns}
        loading={loading}
        onEdit={(r) => setEditing({ ...r, startDate: r.startDate.slice(0, 10) })}
        extraActions={[{ label: 'Delete', icon: Trash2, variant: 'danger', onClick: handleDelete }]}
      />

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{editing.id ? 'Edit Batch' : 'New Batch'}</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Course *</label>
              <select
                required
                value={editing.courseId || ''}
                onChange={(e) => setEditing({ ...editing, courseId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                <option value="">Select course...</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Start Date *</label>
                <input
                  type="date"
                  required
                  value={editing.startDate || ''}
                  onChange={(e) => setEditing({ ...editing, startDate: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Timing *</label>
                <input
                  type="text"
                  required
                  value={editing.timing || ''}
                  onChange={(e) => setEditing({ ...editing, timing: e.target.value })}
                  placeholder="Mon–Fri 7–9 PM"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Total Seats</label>
                <input
                  type="number"
                  value={editing.seatsTotal ?? 20}
                  onChange={(e) => setEditing({ ...editing, seatsTotal: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Seats Left</label>
                <input
                  type="number"
                  value={editing.seatsLeft ?? 10}
                  onChange={(e) => setEditing({ ...editing, seatsLeft: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Mode</label>
                <select
                  value={editing.mode || 'classroom'}
                  onChange={(e) => setEditing({ ...editing, mode: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="classroom">Classroom</option>
                  <option value="online">Online</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={editing.status || 'OPEN'}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="FILLING_FAST">FILLING_FAST</option>
                  <option value="FULL">FULL</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>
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
                {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save Batch
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}


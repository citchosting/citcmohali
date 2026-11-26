'use client';
// apps/admin/src/app/(dashboard)/courses/page.tsx

import React, { useEffect, useState } from 'react';
import { apiRequest, ApiError } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { MediaField } from '@/components/media';
import { Plus, Trash2, X, Loader2 } from 'lucide-react';

interface SubjectOption {
  id: string;
  title: string;
  slug: string;
}

interface CourseItem {
  id: string;
  title: string;
  slug: string;
  subjectId?: string | null;
  subject?: SubjectOption | null;
  shortAnswer: string;
  duration: string;
  mode: string;
  feeFrom: number;
  feeNote?: string;
  level?: string;
  coverId?: string;
  isPopular: boolean;
  aiIncluded: boolean;
  certificate?: string;
  syllabus?: Array<{ module: string; topics: string[] }>;
  status: string;
  sortOrder: number;
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<CourseItem> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [cData, sData] = await Promise.all([
        apiRequest<CourseItem[]>('/admin/collections/courses'),
        apiRequest<SubjectOption[]>('/admin/collections/subjects'),
      ]);
      setCourses(Array.isArray(cData) ? cData : []);
      setSubjects(Array.isArray(sData) ? sData : []);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load courses');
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
        await apiRequest(`/admin/collections/courses/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
      } else {
        await apiRequest('/admin/collections/courses', {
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

  const handleDelete = async (row: CourseItem) => {
    if (!confirm(`Delete course "${row.title}"?`)) return;
    await apiRequest(`/admin/collections/courses/${row.id}`, { method: 'DELETE' });
    await load();
  };

  const columns: ColumnDef<CourseItem>[] = [
    { key: 'title', header: 'Course', isTitle: true },
    {
      key: 'subject',
      header: 'Subject',
      render: (r) => r.subject?.title || '—',
    },
    { key: 'duration', header: 'Duration' },
    {
      key: 'feeFrom',
      header: 'Fees From',
      render: (r) => `₹${Number(r.feeFrom || 0).toLocaleString('en-IN')}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
          {r.status}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Courses</h1>
          <p className="text-sm text-slate-500">Manage training courses, fees, duration, and syllabus.</p>
        </div>
        <button
          onClick={() =>
            setEditing({
              title: '',
              slug: '',
              shortAnswer: '',
              duration: '3 months',
              mode: 'classroom',
              feeFrom: 12000,
              status: 'PUBLISHED',
              isPopular: false,
              aiIncluded: true,
              syllabus: [],
              sortOrder: courses.length,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Add Course
        </button>
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

      <DataTable
        data={courses}
        columns={columns}
        loading={loading}
        onEdit={(r) => setEditing({ ...r })}
        extraActions={[{ label: 'Delete', icon: Trash2, variant: 'danger', onClick: handleDelete }]}
      />

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSave} className="bg-white rounded-xl max-w-2xl w-full p-6 space-y-4 shadow-xl my-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{editing.id ? 'Edit Course' : 'New Course'}</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Course Title *</label>
                <input
                  type="text"
                  required
                  value={editing.title || ''}
                  onChange={(e) => {
                    const title = e.target.value;
                    const slug = !editing.id
                      ? title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
                      : editing.slug;
                    setEditing({ ...editing, title, slug });
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Slug *</label>
                <input
                  type="text"
                  required
                  value={editing.slug || ''}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
                <select
                  value={editing.subjectId || ''}
                  onChange={(e) => setEditing({ ...editing, subjectId: e.target.value || null })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="">— Select Subject —</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Duration *</label>
                <input
                  type="text"
                  required
                  value={editing.duration || ''}
                  onChange={(e) => setEditing({ ...editing, duration: e.target.value })}
                  placeholder="3 months"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Fees From (INR) *</label>
                <input
                  type="number"
                  required
                  value={editing.feeFrom ?? 0}
                  onChange={(e) => setEditing({ ...editing, feeFrom: Number(e.target.value) })}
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
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Short Answer (1-2 sentences) *</label>
              <textarea
                rows={2}
                required
                value={editing.shortAnswer || ''}
                onChange={(e) => setEditing({ ...editing, shortAnswer: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <MediaField
              label="Cover Image"
              value={editing.coverId || ''}
              onChange={(id) => setEditing({ ...editing, coverId: id || undefined })}
            />

            {/* Syllabus Repeater */}
            <div className="space-y-2 border-t border-slate-200 pt-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Syllabus Modules</label>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      syllabus: [...(editing.syllabus || []), { module: '', topics: [] }],
                    })
                  }
                  className="text-xs text-blue-600 hover:underline"
                >
                  + Add Module
                </button>
              </div>
              {(editing.syllabus || []).map((mod, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2 bg-slate-50 rounded-lg">
                  <input
                    type="text"
                    placeholder="Module title"
                    value={mod.module}
                    onChange={(e) => {
                      const next = [...(editing.syllabus || [])];
                      next[idx] = { ...mod, module: e.target.value };
                      setEditing({ ...editing, syllabus: next });
                    }}
                    className="px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Topics (comma-separated)"
                      value={(mod.topics || []).join(', ')}
                      onChange={(e) => {
                        const next = [...(editing.syllabus || [])];
                        next[idx] = {
                          ...mod,
                          topics: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
                        };
                        setEditing({ ...editing, syllabus: next });
                      }}
                      className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = (editing.syllabus || []).filter((_, i) => i !== idx);
                        setEditing({ ...editing, syllabus: next });
                      }}
                      className="text-red-600 px-2 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-6">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(editing.isPopular)}
                  onChange={(e) => setEditing({ ...editing, isPopular: e.target.checked })}
                />
                Popular Course
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(editing.aiIncluded)}
                  onChange={(e) => setEditing({ ...editing, aiIncluded: e.target.checked })}
                />
                AI Tools Included
              </label>
              <select
                value={editing.status || 'PUBLISHED'}
                onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                className="px-2.5 py-1 border border-slate-300 rounded text-xs"
              >
                <option value="DRAFT">DRAFT</option>
                <option value="PUBLISHED">PUBLISHED</option>
              </select>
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
                {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save Course
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}


'use client';
// apps/admin/src/app/(dashboard)/testimonials/page.tsx

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest, ApiError } from '@/lib/api';
import { MessageSquareQuote, Plus, Star, X, Trash2 } from 'lucide-react';
import { DataTable, ColumnDef, ExtraAction } from '@/components/ui/data-table';
import { MediaField } from '@/components/media';

interface TestimonialItem {
  id: string;
  name: string;
  designation: string;
  company: string;
  quote: string;
  avatarId?: string | null;
  rating?: number;
  sortOrder: number;
}

export default function TestimonialsAdminPage() {
  const { activeSite } = useAuth();
  const siteId = activeSite?.siteId;

  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingItem, setEditingItem] = useState<TestimonialItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchTestimonials = async () => {
    if (!siteId) return;
    setLoading(true);
    try {
      const data = await apiRequest<TestimonialItem[]>('/admin/testimonials');
      setTestimonials(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Failed to load testimonials');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTestimonials();
  }, [siteId]);

  const handleOpenNew = () => {
    setEditingItem({
      id: '',
      name: '',
      designation: '',
      company: '',
      quote: '',
      avatarId: null,
      rating: 5,
      sortOrder: testimonials.length,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (item: TestimonialItem) => {
    setEditingItem({ ...item });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !siteId) return;
    setSaving(true);
    setError(null);
    try {
      if (editingItem.id) {
        await apiRequest(`/admin/testimonials/${editingItem.id}`, {
          method: 'PUT',
          body: JSON.stringify(editingItem),
        });
      } else {
        await apiRequest('/admin/testimonials', {
          method: 'POST',
          body: JSON.stringify(editingItem),
        });
      }
      setModalOpen(false);
      await fetchTestimonials();
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: TestimonialItem) => {
    if (!confirm(`Delete testimonial from "${item.name}"?`)) return;
    try {
      await apiRequest(`/admin/testimonials/${item.id}`, { method: 'DELETE' });
      await fetchTestimonials();
    } catch (err: unknown) {
      alert(err instanceof ApiError ? err.message : 'Delete failed');
    }
  };

  const columns: ColumnDef<TestimonialItem>[] = [
    {
      key: 'name',
      header: 'Client & Company',
      isTitle: true,
      render: (t) => (
        <div>
          <span className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
            {t.name}
          </span>
          <p className="text-[11px] text-slate-400 font-normal">
            {t.designation}, {t.company}
          </p>
        </div>
      ),
    },
    {
      key: 'quote',
      header: 'Review Quote',
      className: 'max-w-md',
      render: (t) => <span className="text-slate-600 italic line-clamp-2">&quot;{t.quote}&quot;</span>,
    },
    {
      key: 'rating',
      header: 'Rating',
      render: (t) => (
        <div className="flex items-center gap-1 text-amber-500">
          {[...Array(t.rating || 5)].map((_, i) => (
            <Star key={i} className="w-3.5 h-3.5 fill-amber-500" />
          ))}
        </div>
      ),
    },
  ];

  const extraActions: ExtraAction<TestimonialItem>[] = [
    {
      label: 'Delete',
      icon: Trash2,
      variant: 'danger',
      onClick: handleDelete,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <MessageSquareQuote className="w-5 h-5 text-blue-600" />
            <span>Client Testimonials</span>
          </h1>
          <p className="text-xs text-slate-500">Social proof, executive reviews, and enterprise endorsements.</p>
        </div>
        <button
          onClick={handleOpenNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Testimonial</span>
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

      <DataTable
        data={testimonials}
        columns={columns}
        loading={loading}
        onEdit={handleOpenEdit}
        extraActions={extraActions}
        emptyMessage="No testimonials found. Add your first client testimonial above."
        searchable
      />

      {modalOpen && editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-base font-bold text-slate-900">
                {editingItem.id ? 'Edit Testimonial' : 'Add Testimonial'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Client Name *</label>
                  <input
                    type="text"
                    required
                    value={editingItem.name}
                    onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Company *</label>
                  <input
                    type="text"
                    required
                    value={editingItem.company}
                    onChange={(e) => setEditingItem({ ...editingItem, company: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Designation *</label>
                  <input
                    type="text"
                    required
                    value={editingItem.designation}
                    onChange={(e) => setEditingItem({ ...editingItem, designation: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Rating (1-5)</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={editingItem.rating || 5}
                    onChange={(e) => setEditingItem({ ...editingItem, rating: parseInt(e.target.value, 10) })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
              </div>

              <div>
                <MediaField
                  label="Client Avatar"
                  value={editingItem.avatarId || null}
                  onChange={(id) => setEditingItem({ ...editingItem, avatarId: id })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Quote *</label>
                <textarea
                  rows={3}
                  required
                  value={editingItem.quote}
                  onChange={(e) => setEditingItem({ ...editingItem, quote: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Testimonial'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

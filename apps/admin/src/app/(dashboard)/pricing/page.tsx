'use client';
// apps/admin/src/app/(dashboard)/pricing/page.tsx

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest, ApiError } from '@/lib/api';
import { Receipt, Plus, Edit3, Trash2, CheckCircle, X, Save } from 'lucide-react';

interface PricingItem {
  id: string;
  name: string;
  price: string;
  period?: string;
  features: string[];
  highlighted: boolean;
  ctaLabel: string;
  ctaUrl: string;
  sortOrder: number;
}

export default function PricingAdminPage() {
  const { activeSite } = useAuth();
  const siteId = activeSite?.siteId;

  const [plans, setPlans] = useState<PricingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingItem, setEditingItem] = useState<PricingItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchPricing = async () => {
    if (!siteId) return;
    setLoading(true);
    try {
      const data = await apiRequest<PricingItem[]>('/admin/pricing');
      setPlans(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Failed to load pricing');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPricing();
  }, [siteId]);

  const handleOpenNew = () => {
    setEditingItem({
      id: '',
      name: '',
      price: '',
      period: '/month',
      features: ['Dedicated Project Manager', 'Weekly Sprint Reviews', 'SLA Response Guarantee'],
      highlighted: false,
      ctaLabel: 'Select Plan',
      ctaUrl: '/contact',
      sortOrder: plans.length,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !siteId) return;
    setSaving(true);
    try {
      await apiRequest('/admin/pricing', {
        method: 'POST',
        body: JSON.stringify(editingItem),
      });
      setModalOpen(false);
      await fetchPricing();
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
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Pricing & Retainer Models</h1>
          <p className="text-xs text-slate-500">Transparent engagement structures, team retainers, and enterprise models.</p>
        </div>
        <button
          onClick={handleOpenNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Plan</span>
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Loading plans...</div>
        ) : plans.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">No pricing plans found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Plan Name</th>
                  <th className="py-3 px-4">Price / Period</th>
                  <th className="py-3 px-4">Recommended</th>
                  <th className="py-3 px-4">Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {plans.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">{p.name}</td>
                    <td className="py-3 px-4 font-bold text-blue-600">{p.price} {p.period}</td>
                    <td className="py-3 px-4">
                      {p.highlighted ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-100 text-blue-800">
                          Recommended
                        </span>
                      ) : (
                        <span className="text-slate-400">Standard</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-mono">{p.sortOrder}</td>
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
              <h2 className="text-base font-bold text-slate-900">Add Pricing Plan</h2>
              <button onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Plan Name *</label>
                <input
                  type="text"
                  required
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  placeholder="e.g. Dedicated Squad"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Price *</label>
                  <input
                    type="text"
                    required
                    value={editingItem.price}
                    onChange={(e) => setEditingItem({ ...editingItem, price: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                    placeholder="e.g. $4,500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Period</label>
                  <input
                    type="text"
                    value={editingItem.period}
                    onChange={(e) => setEditingItem({ ...editingItem, period: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                    placeholder="/month"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="highlighted"
                  checked={editingItem.highlighted}
                  onChange={(e) => setEditingItem({ ...editingItem, highlighted: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600"
                />
                <label htmlFor="highlighted" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Mark as Recommended / Highlighted Model
                </label>
              </div>
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg text-xs font-semibold text-slate-700">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 disabled:opacity-50">Save Plan</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


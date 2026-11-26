'use client';
// apps/admin/src/app/(dashboard)/settings/modules/page.tsx

import React, { useEffect, useState } from 'react';
import { apiRequest, ApiError } from '@/lib/api';
import { DEFAULT_MODULES } from '@citc/shared';
import { Loader2, Save } from 'lucide-react';

const MODULE_LABELS: Record<keyof typeof DEFAULT_MODULES, { label: string; desc: string }> = {
  subjects: { label: 'Subjects', desc: 'Course subject categories for mega-menu and tabs' },
  courses: { label: 'Courses', desc: 'Training courses with fees, duration, and syllabus' },
  batches: { label: 'Upcoming Batches', desc: 'Scheduled batch dates, timings, and seat counters' },
  team: { label: 'Trainers & Team', desc: 'Trainers, Centre Head, and staff profiles' },
  placements: { label: 'Placements & Stories', desc: 'Placement statistics, student stories, and hiring partners' },
  reviews: { label: 'Reviews', desc: 'Google and verified student reviews' },
  events: { label: 'Events & Workshops', desc: 'Free workshops, demos, and seminars' },
  gallery: { label: 'Gallery', desc: 'Lab, classroom, and event photo albums' },
  blog: { label: 'Blog', desc: 'Articles, categories, and tags' },
  faqs: { label: 'FAQs', desc: 'Centre, course, and general FAQs' },
  digitalServices: { label: 'Digital Services', desc: 'Agency/IT services for business clients' },
  locations: { label: 'Locations', desc: 'Centre location records' },
  industries: { label: 'Industries', desc: 'Legacy agency industries collection' },
  portfolio: { label: 'Portfolio / Case Studies', desc: 'Legacy agency portfolio projects' },
  technologies: { label: 'Technologies', desc: 'Legacy technologies list' },
  pricingPlans: { label: 'Pricing Plans', desc: 'Legacy SaaS/agency pricing plans' },
  awards: { label: 'Awards', desc: 'Awards & recognitions' },
};

export default function ModulesSettingsPage() {
  const [modules, setModules] = useState<Record<string, boolean>>({ ...DEFAULT_MODULES });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await apiRequest<Record<string, boolean>>('/admin/settings/modules');
        if (data) setModules({ ...DEFAULT_MODULES, ...data });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setMsg(null);
    try {
      const updated = await apiRequest<Record<string, boolean>>('/admin/settings/modules', {
        method: 'PUT',
        body: JSON.stringify(modules),
      });
      setModules(updated);
      setMsg('Module settings saved.');
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading modules...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Modules</h1>
          <p className="text-sm text-slate-500">Enable or disable collections on this centre deployment.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Modules
        </button>
      </div>

      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{msg}</div>}

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {(Object.keys(DEFAULT_MODULES) as Array<keyof typeof DEFAULT_MODULES>).map((key) => {
          const info = MODULE_LABELS[key];
          const enabled = Boolean(modules[key]);
          return (
            <label key={key} className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50">
              <div>
                <div className="font-medium text-sm text-slate-900">{info.label}</div>
                <div className="text-xs text-slate-500">{info.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setModules({ ...modules, [key]: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
            </label>
          );
        })}
      </div>
    </div>
  );
}


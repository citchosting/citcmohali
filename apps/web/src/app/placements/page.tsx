// apps/web/src/app/placements/page.tsx
import React from 'react';
import { fetchPublic } from '@/lib/public-collections';

export default async function PlacementsPage() {
  const data = await fetchPublic<{
    stats: Array<{ id: string; label: string; value: string; suffix?: string; asOfDate: string }>;
    stories: Array<{ id: string; name: string; companyName?: string; role?: string; quote: string }>;
    partners: Array<{ id: string; name: string }>;
  }>('/public/collections/placements', { stats: [], stories: [], partners: [] });

  return (
    <div className="container-custom py-12 space-y-12">
      <div className="space-y-2 max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text)]">Student Placements</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Dated placement statistics, verified student journeys, and hiring partners.
        </p>
      </div>

      {data.stats.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {data.stats.map((st) => (
            <div key={st.id} className="p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] text-center">
              <div className="text-3xl font-black text-[var(--color-primary)]">
                {st.value}{st.suffix || ''}
              </div>
              <div className="text-sm font-semibold text-[var(--color-text)] mt-1">{st.label}</div>
              <div className="text-xs text-[var(--color-text-muted)] mt-1">
                As of {new Date(st.asOfDate).toLocaleDateString('en-IN')}
              </div>
            </div>
          ))}
        </div>
      )}

      {data.stories.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {data.stories.map((s) => (
            <div key={s.id} className="p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] space-y-3">
              <p className="text-sm text-[var(--color-text)] italic">&ldquo;{s.quote}&rdquo;</p>
              <div>
                <div className="font-bold text-sm text-[var(--color-text)]">{s.name}</div>
                <div className="text-xs text-[var(--color-text-muted)]">
                  {[s.role, s.companyName].filter(Boolean).join(' at ')}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {data.partners.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xl font-bold text-[var(--color-text)]">Hiring Partners</h2>
          <div className="flex flex-wrap gap-3">
            {data.partners.map((p) => (
              <span key={p.id} className="px-4 py-2 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-semibold">
                {p.name}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


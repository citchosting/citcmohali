// apps/web/src/app/trainers/page.tsx
import React from 'react';
import { fetchPublic } from '@/lib/public-collections';

export default async function TrainersPage() {
  const members = await fetchPublic<
    Array<{
      id: string;
      name: string;
      designation: string;
      kind?: string;
      experienceYears?: number;
      specialisations?: string[];
    }>
  >('/public/collections/team', []);

  const personSchemas = members.map((m) => ({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: m.name,
    jobTitle: m.designation,
  }));

  return (
    <div className="container-custom py-12 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchemas) }}
      />
      <div className="space-y-2 max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text)]">Trainers &amp; Mentors</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Learn directly from industry practitioners with real production experience.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {members.map((m) => (
          <div key={m.id} className="p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] space-y-3">
            <div>
              <h2 className="text-lg font-bold text-[var(--color-text)]">{m.name}</h2>
              <p className="text-xs text-[var(--color-primary)] font-semibold">{m.designation}</p>
            </div>
            {m.experienceYears && (
              <p className="text-xs text-[var(--color-text-muted)]">{m.experienceYears}+ years experience</p>
            )}
            {Array.isArray(m.specialisations) && m.specialisations.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {m.specialisations.map((sp, i) => (
                  <span key={i} className="px-2 py-0.5 rounded bg-[var(--color-bg-subtle)] text-[11px]">
                    {sp}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}


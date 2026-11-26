// apps/web/src/app/digital-services/page.tsx
import React from 'react';
import { fetchPublic } from '@/lib/public-collections';
import { CounsellingForm } from '@citc/sections';
import { getSiteContext } from '@/lib/site-context';

export default async function DigitalServicesPage() {
  const [ctx, services] = await Promise.all([
    getSiteContext(),
    fetchPublic<Array<{ id: string; title: string; slug: string; excerpt: string }>>('/public/collections/services', []),
  ]);

  return (
    <div className="container-custom py-12 grid grid-cols-1 lg:grid-cols-3 gap-10">
      <div className="lg:col-span-2 space-y-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text)]">Digital &amp; Software Services</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {services.map((s) => (
            <div key={s.id} className="p-5 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] space-y-2">
              <h2 className="font-bold text-base text-[var(--color-text)]">{s.title}</h2>
              <p className="text-xs text-[var(--color-text-muted)]">{s.excerpt}</p>
            </div>
          ))}
        </div>
      </div>
      <CounsellingForm variant="inline" source="digital-services" phone={ctx.centre?.profile.phones?.[0]} />
    </div>
  );
}


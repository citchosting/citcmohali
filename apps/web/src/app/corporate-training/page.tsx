// apps/web/src/app/corporate-training/page.tsx
import React from 'react';
import { CounsellingForm } from '@citc/sections';
import { getSiteContext } from '@/lib/site-context';

export default async function CorporateTrainingPage() {
  const ctx = await getSiteContext();
  return (
    <div className="container-custom py-12 grid grid-cols-1 lg:grid-cols-3 gap-10">
      <div className="lg:col-span-2 space-y-4">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text)]">Corporate IT Training</h1>
        <p className="text-base text-[var(--color-text-muted)] leading-relaxed">
          Upskill your engineering, cloud, data, and AI teams with tailored instructor-led bootcamps at your office or CITC {ctx.centre?.profile.name || 'Centre'}.
        </p>
      </div>
      <CounsellingForm variant="inline" source="corporate-training" phone={ctx.centre?.profile.phones?.[0]} />
    </div>
  );
}


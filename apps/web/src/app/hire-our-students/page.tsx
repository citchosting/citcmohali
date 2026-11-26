// apps/web/src/app/hire-our-students/page.tsx
import React from 'react';
import { CounsellingForm } from '@citc/sections';
import { getSiteContext } from '@/lib/site-context';

export default async function HireOurStudentsPage() {
  const ctx = await getSiteContext();
  return (
    <div className="container-custom py-12 grid grid-cols-1 lg:grid-cols-3 gap-10">
      <div className="lg:col-span-2 space-y-4">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text)]">Hire Our Trained Students</h1>
        <p className="text-base text-[var(--color-text-muted)] leading-relaxed">
          Zero-fee campus placement drives. Interview pre-screened Full-Stack, Python, Data, and Cloud candidates trained on real projects.
        </p>
      </div>
      <CounsellingForm variant="inline" source="hire-our-students" phone={ctx.centre?.profile.phones?.[0]} />
    </div>
  );
}


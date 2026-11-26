// apps/web/src/app/events/[slug]/page.tsx
import React from 'react';
import { notFound } from 'next/navigation';
import { fetchPublic } from '@/lib/public-collections';
import { getSiteContext } from '@/lib/site-context';
import { CounsellingForm } from '@citc/sections';

export default async function EventDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [ctx, ev] = await Promise.all([
    getSiteContext(),
    fetchPublic<{ id: string; title: string; slug: string; isFree: boolean; startAt: string; mode: string; venue?: string } | null>(
      `/public/collections/events/${slug}`,
      null,
    ),
  ]);

  if (!ev) notFound();

  const eventSchema = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: ev.title,
    startDate: ev.startAt,
    isAccessibleForFree: ev.isFree,
    location: {
      '@type': 'Place',
      name: ev.venue || ctx.centre?.profile.fullName || 'CITC Centre',
    },
  };

  return (
    <div className="container-custom py-12 grid grid-cols-1 lg:grid-cols-3 gap-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(eventSchema) }} />
      <div className="lg:col-span-2 space-y-4">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-[var(--color-primary-subtle)] text-[var(--color-primary)]">
          {ev.isFree ? 'Free Workshop' : 'Event'}
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text)]">{ev.title}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          {new Date(ev.startAt).toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short' })} • {ev.mode}
        </p>
      </div>
      <CounsellingForm
        variant="inline"
        source={`workshop:${ev.slug}`}
        prefillCourse={ev.title}
        phone={ctx.centre?.profile.phones?.[0]}
        whatsapp={ctx.centre?.profile.whatsappNumber}
      />
    </div>
  );
}


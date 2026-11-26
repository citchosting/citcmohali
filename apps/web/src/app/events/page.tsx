// apps/web/src/app/events/page.tsx
import React from 'react';
import Link from 'next/link';
import { fetchPublic } from '@/lib/public-collections';

export default async function EventsPage() {
  const events = await fetchPublic<
    Array<{ id: string; title: string; slug: string; type: string; isFree: boolean; startAt: string; mode: string }>
  >('/public/collections/events', []);

  return (
    <div className="container-custom py-12 space-y-8">
      <div className="space-y-2 max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text)]">Workshops &amp; Events</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Join free hands-on workshops, live demos, and career seminars at our centre.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {events.map((ev) => (
          <Link
            key={ev.id}
            href={`/events/${ev.slug}`}
            className="p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-primary)] space-y-3"
          >
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--color-primary-subtle)] text-[var(--color-primary)]">
              {ev.isFree ? 'FREE' : ev.type}
            </span>
            <h2 className="text-lg font-bold text-[var(--color-text)]">{ev.title}</h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              {new Date(ev.startAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} • {ev.mode}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}


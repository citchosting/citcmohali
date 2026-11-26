// apps/web/src/app/courses/page.tsx
import React from 'react';
import Link from 'next/link';
import { fetchPublic } from '@/lib/public-collections';
import { getSiteContext } from '@/lib/site-context';

export default async function CoursesIndexPage() {
  const [ctx, subjects] = await Promise.all([
    getSiteContext(),
    fetchPublic<Array<{ id: string; title: string; slug: string; courses: Array<{ id: string; title: string; slug: string; duration: string; mode: string; feeFrom: number; shortAnswer: string }> }>>('/public/collections/courses?grouped=true', []),
  ]);

  const city = ctx.centre?.profile.city || ctx.centre?.profile.name || 'CITC';

  return (
    <div className="container-custom py-12 space-y-10">
      <div className="space-y-2 max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text)]">
          IT &amp; Career Courses in {city}
        </h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Hands-on training with live projects, industry mentors, and placement assistance.
        </p>
      </div>

      {subjects.map((sub) => (
        <section key={sub.id} className="space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
            <h2 className="text-xl font-bold text-[var(--color-text)]">{sub.title}</h2>
            <Link href={`/courses/${sub.slug}`} className="text-xs font-semibold text-[var(--color-primary)] hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sub.courses.map((c) => (
              <Link
                key={c.id}
                href={`/courses/${sub.slug}/${c.slug}`}
                className="p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-primary)] transition-colors space-y-3"
              >
                <div className="flex justify-between text-xs text-[var(--color-text-muted)]">
                  <span>{c.duration}</span>
                  <span className="capitalize">{c.mode}</span>
                </div>
                <h3 className="text-lg font-bold text-[var(--color-text)]">{c.title}</h3>
                <p className="text-xs text-[var(--color-text-muted)] line-clamp-2">{c.shortAnswer}</p>
                <div className="text-sm font-bold text-[var(--color-primary)] pt-1">
                  Fees from ₹{Number(c.feeFrom).toLocaleString('en-IN')}
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}


// apps/web/src/app/courses/[subject]/page.tsx
import React from 'react';
import Link from 'next/link';
import { fetchPublic } from '@/lib/public-collections';

export default async function SubjectCoursesPage({
  params,
}: {
  params: Promise<{ subject: string }>;
}) {
  const { subject } = await params;
  const courses = await fetchPublic<
    Array<{
      id: string;
      title: string;
      slug: string;
      duration: string;
      mode: string;
      feeFrom: number;
      shortAnswer: string;
      subject?: { title: string; slug: string } | null;
    }>
  >(`/public/collections/courses?subject=${encodeURIComponent(subject)}`, []);

  const subjectTitle = courses[0]?.subject?.title || subject.replace(/-/g, ' ');

  return (
    <div className="container-custom py-12 space-y-8">
      <div>
        <Link href="/courses" className="text-xs font-semibold text-[var(--color-primary)] hover:underline">
          ← All Courses
        </Link>
        <h1 className="text-3xl font-extrabold text-[var(--color-text)] mt-2 capitalize">{subjectTitle}</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((c) => (
          <Link
            key={c.id}
            href={`/courses/${subject}/${c.slug}`}
            className="p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-primary)] transition-colors space-y-3"
          >
            <div className="flex justify-between text-xs text-[var(--color-text-muted)]">
              <span>{c.duration}</span>
              <span className="capitalize">{c.mode}</span>
            </div>
            <h2 className="text-lg font-bold text-[var(--color-text)]">{c.title}</h2>
            <p className="text-xs text-[var(--color-text-muted)]">{c.shortAnswer}</p>
            <div className="text-sm font-bold text-[var(--color-primary)]">
              Fees from ₹{Number(c.feeFrom).toLocaleString('en-IN')}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}


// apps/web/src/app/courses/[subject]/[course]/page.tsx
import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { fetchPublic } from '@/lib/public-collections';
import { getSiteContext } from '@/lib/site-context';
import { CounsellingForm } from '@citc/sections';
import { CitcRenderer, type TipTapNode } from '@citc/renderer';

interface CourseDetail {
  id: string;
  title: string;
  slug: string;
  shortAnswer: string;
  duration: string;
  mode: string;
  feeFrom: number;
  feeNote?: string;
  certificate?: string;
  syllabus?: Array<{ module: string; topics: string[] }>;
  body?: TipTapNode;
  subject?: { title: string; slug: string } | null;
  batches?: Array<{ id: string; startDate: string; timing: string; mode: string; seatsLeft: number }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ subject: string; course: string }>;
}): Promise<Metadata> {
  const { course } = await params;
  const [ctx, data] = await Promise.all([
    getSiteContext(),
    fetchPublic<CourseDetail | null>(`/public/collections/courses/${course}`, null),
  ]);
  if (!data) return {};
  const city = ctx.centre?.profile.city || ctx.centre?.profile.name || 'Ahmedabad';
  return {
    title: `${data.title} Course in ${city} | Fees, Duration & Next Batch`,
    description: data.shortAnswer,
  };
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ subject: string; course: string }>;
}) {
  const { subject, course } = await params;
  const [ctx, data] = await Promise.all([
    getSiteContext(),
    fetchPublic<CourseDetail | null>(`/public/collections/courses/${course}`, null),
  ]);

  if (!data) notFound();

  const city = ctx.centre?.profile.city || ctx.centre?.profile.name || 'Ahmedabad';
  const courseSchema = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: data.title,
    description: data.shortAnswer,
    provider: {
      '@type': 'EducationalOrganization',
      name: ctx.centre?.profile.fullName || `CITC ${city}`,
    },
    offers: {
      '@type': 'Offer',
      price: data.feeFrom,
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
    },
    hasCourseInstance: (data.batches || []).map((b) => ({
      '@type': 'CourseInstance',
      courseMode: b.mode,
      startDate: b.startDate,
    })),
  };

  return (
    <div className="container-custom py-12 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(courseSchema) }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-6">
          <div className="text-xs text-[var(--color-text-muted)] flex gap-2">
            <Link href="/courses" className="hover:underline">Courses</Link>
            <span>/</span>
            <Link href={`/courses/${subject}`} className="hover:underline capitalize">
              {data.subject?.title || subject}
            </Link>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text)]">
            {data.title} in {city}
          </h1>
          <p className="text-base text-[var(--color-text-muted)] leading-relaxed">{data.shortAnswer}</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
              <div className="text-[11px] text-[var(--color-text-muted)]">Duration</div>
              <div className="font-bold text-sm text-[var(--color-text)]">{data.duration}</div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
              <div className="text-[11px] text-[var(--color-text-muted)]">Fees From</div>
              <div className="font-bold text-sm text-[var(--color-primary)]">
                ₹{Number(data.feeFrom).toLocaleString('en-IN')}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
              <div className="text-[11px] text-[var(--color-text-muted)]">Mode</div>
              <div className="font-bold text-sm text-[var(--color-text)] capitalize">{data.mode}</div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
              <div className="text-[11px] text-[var(--color-text-muted)]">Certificate</div>
              <div className="font-bold text-sm text-[var(--color-text)]">{data.certificate || 'Included'}</div>
            </div>
          </div>

          {Array.isArray(data.syllabus) && data.syllabus.length > 0 && (
            <div className="space-y-3 pt-4">
              <h2 className="text-xl font-bold text-[var(--color-text)]">Course Syllabus</h2>
              <div className="space-y-2">
                {data.syllabus.map((mod, idx) => (
                  <details
                    key={idx}
                    open={idx === 0}
                    className="p-4 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]"
                  >
                    <summary className="font-bold text-sm text-[var(--color-text)] cursor-pointer">
                      {mod.module}
                    </summary>
                    <ul className="list-disc pl-5 mt-2 space-y-1 text-xs text-[var(--color-text-muted)]">
                      {(mod.topics || []).map((t, ti) => (
                        <li key={ti}>{t}</li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            </div>
          )}

          {data.body && <CitcRenderer doc={data.body} />}
        </div>

        <div className="space-y-6">
          <CounsellingForm
            variant="inline"
            source={`course-detail:${data.slug}`}
            prefillCourse={data.title}
            courses={[{ id: data.id, title: data.title, slug: data.slug }]}
            phone={ctx.centre?.profile.phones?.[0]}
            whatsapp={ctx.centre?.profile.whatsappNumber}
          />
        </div>
      </div>
    </div>
  );
}


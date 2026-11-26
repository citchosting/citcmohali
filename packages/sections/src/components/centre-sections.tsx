'use client';
// packages/sections/src/components/centre-sections.tsx

import React, { useState } from 'react';
import {
  resolveVariables,
  type CentreContext,
  type SectionInstance,
} from '@citc/shared';
import { SectionWrapper } from './section-wrapper.js';

function openCounsellingModal(source: string, course?: string) {
  if (typeof window !== 'undefined') {
    const fn = (window as unknown as { __openCounselling?: (opts: { source: string; course?: string }) => void })
      .__openCounselling;
    if (fn) {
      fn({ source, course });
      return;
    }
    window.location.href = '/contact';
  }
}

function resolveText(text: unknown, ctx?: CentreContext): string {
  if (!text || typeof text !== 'string') return '';
  return ctx ? resolveVariables(text, ctx) : text;
}

// =========================================================================
// 1. CENTRE AT A GLANCE
// =========================================================================
export function CentreAtAGlanceSection({
  section,
}: {
  section: SectionInstance<{
    heading?: string;
    subtitle?: string;
    centreContext?: CentreContext;
  }>;
}) {
  const { content, settings } = section;
  const ctx = content.centreContext;
  const overrides = ctx?.profile.overrides;

  const tiles = [
    {
      key: 'nextBatchDate',
      label: overrides?.nextBatchDate?.label || 'Next Batch Starts',
      value: overrides?.nextBatchDate?.value || (ctx?.computed.nextBatchDate ? new Date(ctx.computed.nextBatchDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Every Monday'),
      hidden: overrides?.nextBatchDate?.hidden,
    },
    {
      key: 'feesFrom',
      label: overrides?.feesFrom?.label || 'Course Fees From',
      value: overrides?.feesFrom?.value || ctx?.computed.feesFrom || '₹12,000',
      hidden: overrides?.feesFrom?.hidden,
    },
    {
      key: 'trainerCount',
      label: overrides?.trainerCount?.label || 'Industry Trainers',
      value: overrides?.trainerCount?.value || (ctx?.computed.trainerCount ? `${ctx.computed.trainerCount}+` : '8+'),
      hidden: overrides?.trainerCount?.hidden,
    },
    {
      key: 'googleRating',
      label: overrides?.googleRating?.label || 'Google Rating',
      value: overrides?.googleRating?.value || (ctx?.computed.googleRating ? `${ctx.computed.googleRating} ★` : '4.8 ★'),
      hidden: overrides?.googleRating?.hidden,
    },
    {
      key: 'coursesCount',
      label: overrides?.coursesCount?.label || 'Career Courses',
      value: overrides?.coursesCount?.value || (ctx?.computed.coursesCount ? `${ctx.computed.coursesCount}+` : '10+'),
      hidden: overrides?.coursesCount?.hidden,
    },
    {
      key: 'placedStudentsCount',
      label: overrides?.placedStudentsCount?.label || 'Students Placed',
      value: overrides?.placedStudentsCount?.value || ctx?.computed.placedStudentsCount || '300+',
      hidden: overrides?.placedStudentsCount?.hidden,
    },
  ].filter((t) => !t.hidden);

  return (
    <SectionWrapper settings={settings}>
      <div className="space-y-8">
        {(content.heading || content.subtitle) && (
          <div className="text-center max-w-2xl mx-auto space-y-2">
            {content.heading && (
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-text)]">
                {resolveText(content.heading, ctx)}
              </h2>
            )}
            {content.subtitle && (
              <p className="text-sm text-[var(--color-text-muted)]">{resolveText(content.subtitle, ctx)}</p>
            )}
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {tiles.map((tile) => (
            <div
              key={tile.key}
              className="p-4 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-center space-y-1"
            >
              <div className="text-xl sm:text-2xl font-extrabold text-[var(--color-primary)]">{tile.value}</div>
              <div className="text-xs text-[var(--color-text-muted)] font-medium">{tile.label}</div>
            </div>
          ))}
        </div>
      </div>
    </SectionWrapper>
  );
}

// =========================================================================
// 2. COURSES BY SUBJECT
// =========================================================================
interface CourseCardData {
  id: string;
  title: string;
  slug: string;
  duration: string;
  mode: string;
  feeFrom: number;
  shortAnswer: string;
  subject?: { id: string; title: string; slug: string } | null;
}

interface SubjectGroupData {
  id: string;
  title: string;
  slug: string;
  courses: CourseCardData[];
}

export function CoursesBySubjectSection({
  section,
}: {
  section: SectionInstance<{
    title?: string;
    subtitle?: string;
    centreContext?: CentreContext;
    subjects?: SubjectGroupData[];
    courses?: CourseCardData[];
  }>;
}) {
  const { content, settings } = section;
  const ctx = content.centreContext;
  const resolved = (section.resolvedData as { subjects?: SubjectGroupData[]; courses?: CourseCardData[] } | undefined) || {};
  const subjects = resolved.subjects || content.subjects || [];
  const flatCourses = resolved.courses || content.courses || [];

  const [activeSubject, setActiveSubject] = useState<string>('all');

  const visibleCourses =
    activeSubject === 'all'
      ? subjects.length > 0
        ? subjects.flatMap((s) => s.courses.map((c) => ({ ...c, subject: { id: s.id, title: s.title, slug: s.slug } })))
        : flatCourses
      : subjects.find((s) => s.slug === activeSubject)?.courses || [];

  if (subjects.length === 0 && flatCourses.length === 0) {
    return null;
  }

  return (
    <SectionWrapper settings={settings}>
      <div className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          {content.title && (
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-text)]">
              {resolveText(content.title, ctx)}
            </h2>
          )}
          {content.subtitle && (
            <p className="text-sm text-[var(--color-text-muted)]">{resolveText(content.subtitle, ctx)}</p>
          )}
        </div>

        {subjects.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSubject('all')}
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
                activeSubject === 'all'
                  ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                  : 'bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--color-border)]'
              }`}
            >
              All Courses
            </button>
            {subjects.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setActiveSubject(sub.slug)}
                className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
                  activeSubject === sub.slug
                    ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                    : 'bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--color-border)]'
                }`}
              >
                {sub.title}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleCourses.slice(0, 9).map((course) => {
            const subSlug = course.subject?.slug || 'general';
            return (
              <div
                key={course.id}
                className="flex flex-col justify-between p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                    <span className="font-semibold text-[var(--color-primary)]">
                      {course.subject?.title || 'Course'}
                    </span>
                    <span>{course.duration}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[var(--color-text)]">{course.title}</h3>
                  <p className="text-xs text-[var(--color-text-muted)] line-clamp-2">{course.shortAnswer}</p>
                </div>

                <div className="space-y-3 pt-2 border-t border-[var(--color-border)]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--color-text-muted)] capitalize">{course.mode}</span>
                    <span className="font-bold text-[var(--color-text)]">
                      From ₹{Number(course.feeFrom || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <a
                      href={`/courses/${subSlug}/${course.slug}`}
                      className="flex-1 text-center py-2 px-3 rounded-lg border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text)]"
                    >
                      View Syllabus
                    </a>
                    <button
                      type="button"
                      onClick={() => openCounsellingModal(`course-card:${course.slug}`, course.title)}
                      className="flex-1 py-2 px-3 rounded-lg bg-[var(--color-primary)] text-white text-xs font-semibold"
                    >
                      Book Free Demo
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SectionWrapper>
  );
}

// =========================================================================
// 3. BOOK STRIP
// =========================================================================
export function BookStripSection({
  section,
}: {
  section: SectionInstance<{
    text?: string;
    subText?: string;
    buttonLabel?: string;
    centreContext?: CentreContext;
  }>;
}) {
  const { content, settings } = section;
  const ctx = content.centreContext;

  return (
    <SectionWrapper settings={settings}>
      <div className="p-6 sm:p-8 rounded-2xl bg-[var(--color-primary)] text-white flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-1 text-center sm:text-left">
          <h3 className="text-lg sm:text-xl font-bold">
            {resolveText(content.text || 'Not sure which course fits your goal?', ctx)}
          </h3>
          {content.subText && (
            <p className="text-xs sm:text-sm text-white/85">{resolveText(content.subText, ctx)}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => openCounsellingModal('strip')}
          className="px-6 py-3 rounded-[var(--radius-button)] bg-white text-slate-900 font-bold text-sm shrink-0 hover:bg-slate-100"
        >
          {content.buttonLabel || 'Book Free Counselling'}
        </button>
      </div>
    </SectionWrapper>
  );
}

// =========================================================================
// 4. RESULTS (PLACEMENT STATS + STUDENT STORIES + HIRING PARTNERS)
// =========================================================================
export function ResultsSection({
  section,
}: {
  section: SectionInstance<{
    title?: string;
    subtitle?: string;
    centreContext?: CentreContext;
  }>;
}) {
  const { content, settings } = section;
  const ctx = content.centreContext;
  const resolved = (section.resolvedData as {
    stats?: Array<{ id: string; label: string; value: string; suffix?: string; asOfDate: string; isSample?: boolean }>;
    stories?: Array<{ id: string; name: string; slug: string; companyName?: string; role?: string; quote: string }>;
    partners?: Array<{ id: string; name: string }>;
  } | undefined) || {};

  const stats = resolved.stats || [];
  const stories = resolved.stories || [];
  const partners = resolved.partners || [];

  if (stats.length === 0 && stories.length === 0 && partners.length === 0) return null;

  return (
    <SectionWrapper settings={settings}>
      <div className="space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-text)]">
            {resolveText(content.title || 'Placement Outcomes', ctx)}
          </h2>
          {content.subtitle && (
            <p className="text-sm text-[var(--color-text-muted)]">{resolveText(content.subtitle, ctx)}</p>
          )}
        </div>

        {stats.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {stats.map((st) => (
              <div
                key={st.id}
                className="p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] text-center space-y-1"
              >
                <div className="text-3xl font-black text-[var(--color-primary)]">
                  {st.value}
                  {st.suffix || ''}
                </div>
                <div className="text-sm font-semibold text-[var(--color-text)]">{st.label}</div>
                <div className="text-[11px] text-[var(--color-text-muted)]">
                  As of {new Date(st.asOfDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                </div>
              </div>
            ))}
          </div>
        )}

        {stories.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {stories.slice(0, 3).map((story) => (
              <div
                key={story.id}
                className="p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] space-y-3"
              >
                <p className="text-sm text-[var(--color-text)] italic">&ldquo;{story.quote}&rdquo;</p>
                <div>
                  <div className="font-bold text-sm text-[var(--color-text)]">{story.name}</div>
                  <div className="text-xs text-[var(--color-text-muted)]">
                    {[story.role, story.companyName].filter(Boolean).join(' at ')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {partners.length > 0 && (
          <div className="pt-4 text-center space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
              Hiring Partners
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              {partners.map((p) => (
                <span
                  key={p.id}
                  className="px-4 py-2 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text)]"
                >
                  {p.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </SectionWrapper>
  );
}

// =========================================================================
// 5. REVIEWS (AUTO-HIDES IF < 3 REVIEWS)
// =========================================================================
export function ReviewsSection({
  section,
}: {
  section: SectionInstance<{
    title?: string;
    subtitle?: string;
    centreContext?: CentreContext;
  }>;
}) {
  const { content, settings } = section;
  const ctx = content.centreContext;
  const reviews =
    (section.resolvedData as Array<{
      id: string;
      authorName: string;
      rating: number;
      text: string;
      source: string;
    }> | undefined) || [];

  if (reviews.length < 3) return null;

  return (
    <SectionWrapper settings={settings}>
      <div className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-text)]">
            {resolveText(content.title || 'Student Reviews', ctx)}
          </h2>
          {ctx?.profile.googleRating?.rating && (
            <p className="text-sm font-medium text-[var(--color-primary)]">
              ★ {ctx.profile.googleRating.rating} / 5 ({ctx.profile.googleRating.reviewCount || reviews.length} Google Reviews)
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {reviews.slice(0, 6).map((r) => (
            <div
              key={r.id}
              className="p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] space-y-3"
            >
              <div className="text-amber-500 text-sm">{'★'.repeat(Math.max(1, Math.min(5, r.rating)))}</div>
              <p className="text-sm text-[var(--color-text)] leading-relaxed">&ldquo;{r.text}&rdquo;</p>
              <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                <span className="font-semibold text-[var(--color-text)]">{r.authorName}</span>
                <span>{r.source}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SectionWrapper>
  );
}

// =========================================================================
// 6. UPCOMING BATCHES + FREE WORKSHOP
// =========================================================================
export function UpcomingBatchesSection({
  section,
}: {
  section: SectionInstance<{
    title?: string;
    subtitle?: string;
    centreContext?: CentreContext;
  }>;
}) {
  const { content, settings } = section;
  const ctx = content.centreContext;
  const resolved = (section.resolvedData as {
    batches?: Array<{
      id: string;
      startDate: string;
      timing: string;
      mode: string;
      seatsTotal: number;
      seatsLeft: number;
      status: string;
      course?: { title: string; slug: string };
    }>;
    events?: Array<{
      id: string;
      title: string;
      slug: string;
      startAt: string;
      mode: string;
      isFree: boolean;
    }>;
  } | undefined) || {};

  const batches = resolved.batches || [];
  const events = resolved.events || [];
  if (batches.length === 0 && events.length === 0) return null;

  return (
    <SectionWrapper settings={settings}>
      <div className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-text)]">
            {resolveText(content.title || 'Upcoming Batches', ctx)}
          </h2>
          {content.subtitle && (
            <p className="text-sm text-[var(--color-text-muted)]">{resolveText(content.subtitle, ctx)}</p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {batches.slice(0, 5).map((b) => {
              const pct = b.seatsTotal > 0 ? Math.min(100, Math.round(((b.seatsTotal - b.seatsLeft) / b.seatsTotal) * 100)) : 50;
              return (
                <div
                  key={b.id}
                  className="p-4 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="font-bold text-sm text-[var(--color-text)]">{b.course?.title || 'Batch'}</div>
                    <div className="text-xs text-[var(--color-text-muted)]">
                      Starts {new Date(b.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} • {b.timing} • {b.mode}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <div className="w-32 h-1.5 rounded-full bg-[var(--color-bg-subtle)] overflow-hidden">
                        <div className="h-full bg-[var(--color-primary)]" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-[11px] font-medium text-amber-600">{b.seatsLeft} seats left</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCounsellingModal(`batch:${b.id}`, b.course?.title)}
                    className="px-4 py-2 rounded-lg bg-[var(--color-primary)] text-white text-xs font-semibold shrink-0"
                  >
                    Reserve Seat
                  </button>
                </div>
              );
            })}
          </div>

          {events[0] && (
            <div className="p-6 rounded-2xl bg-[var(--color-primary-subtle)] border border-[var(--color-border)] flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-bold bg-[var(--color-primary)] text-white">
                  {events[0].isFree ? 'FREE WORKSHOP' : 'UPCOMING EVENT'}
                </span>
                <h3 className="text-lg font-bold text-[var(--color-text)]">{events[0].title}</h3>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {new Date(events[0].startAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} • {events[0].mode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCounsellingModal(`workshop:${events[0]!.slug}`, events[0]!.title)}
                className="w-full py-2.5 px-4 rounded-lg bg-[var(--color-primary)] text-white text-xs font-bold"
              >
                Register Free
              </button>
            </div>
          )}
        </div>
      </div>
    </SectionWrapper>
  );
}

// =========================================================================
// 7. FOR BUSINESS
// =========================================================================
export function ForBusinessSection({
  section,
}: {
  section: SectionInstance<{
    title?: string;
    subtitle?: string;
    cards?: Array<{ title: string; description: string; href: string; cta: string }>;
    centreContext?: CentreContext;
  }>;
}) {
  const { content, settings } = section;
  const ctx = content.centreContext;
  const cards = content.cards || [];

  return (
    <SectionWrapper settings={settings}>
      <div className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-text)]">
            {resolveText(content.title || 'For Businesses', ctx)}
          </h2>
          {content.subtitle && (
            <p className="text-sm text-[var(--color-text-muted)]">{resolveText(content.subtitle, ctx)}</p>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {cards.map((c, idx) => (
            <a
              key={idx}
              href={c.href || '/contact'}
              className="p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-primary)] transition-colors space-y-3"
            >
              <h3 className="text-lg font-bold text-[var(--color-text)]">{c.title}</h3>
              <p className="text-xs text-[var(--color-text-muted)]">{c.description}</p>
              <div className="text-xs font-semibold text-[var(--color-primary)]">{c.cta || 'Learn More →'}</div>
            </a>
          ))}
        </div>
      </div>
    </SectionWrapper>
  );
}

// =========================================================================
// 8. VISIT CENTRE (LAZY MAP BEHIND CLICK-TO-LOAD)
// =========================================================================
export function VisitCentreSection({
  section,
}: {
  section: SectionInstance<{
    title?: string;
    subtitle?: string;
    centreContext?: CentreContext;
  }>;
}) {
  const { content, settings } = section;
  const ctx = content.centreContext;
  const [mapLoaded, setMapLoaded] = useState(false);

  const addr = ctx?.profile.address;
  const fullAddress = [addr?.street, addr?.area, addr?.city, addr?.state, addr?.pin].filter(Boolean).join(', ');
  const mapUrl = ctx?.profile.mapEmbedUrl;

  return (
    <SectionWrapper settings={settings}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        <div className="space-y-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-text)]">
            {resolveText(content.title || 'Visit Our Centre', ctx)}
          </h2>
          {fullAddress && <p className="text-sm text-[var(--color-text-muted)]">{fullAddress}</p>}
          {ctx?.profile.phones?.[0] && (
            <p className="text-sm font-medium text-[var(--color-text)]">Phone: {ctx.profile.phones[0]}</p>
          )}
          <div className="flex flex-wrap gap-3 pt-2">
            {ctx?.profile.googleBusinessUrl && (
              <a
                href={ctx.profile.googleBusinessUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-lg border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text)]"
              >
                Get Directions
              </a>
            )}
            <button
              type="button"
              onClick={() => openCounsellingModal('visit-centre')}
              className="px-4 py-2 rounded-lg bg-[var(--color-primary)] text-white text-xs font-semibold"
            >
              Book Centre Visit
            </button>
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface)] min-h-[260px] flex items-center justify-center">
          {mapLoaded && mapUrl ? (
            <iframe
              src={mapUrl}
              className="w-full h-72 border-0"
              loading="lazy"
              title="Centre Location Map"
            />
          ) : (
            <div className="p-8 text-center space-y-3">
              <p className="text-xs text-[var(--color-text-muted)]">
                Interactive map is loaded on demand to keep the page fast.
              </p>
              {mapUrl && (
                <button
                  type="button"
                  onClick={() => setMapLoaded(true)}
                  className="px-4 py-2 rounded-lg bg-[var(--color-primary)] text-white text-xs font-semibold"
                >
                  Load Interactive Map
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </SectionWrapper>
  );
}


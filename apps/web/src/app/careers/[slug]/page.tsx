// apps/web/src/app/careers/[slug]/page.tsx
import Link from 'next/link';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { CitcRenderer } from '@citc/renderer';
import { CareerApplyModal } from '@/components/forms/career-apply-modal';
import { ChevronRight, MapPin, Briefcase, Clock, Send, ArrowRight } from 'lucide-react';
import { buildJobPostingSchema, buildBreadcrumbSchema } from '@citc/shared';

interface JobDetailProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: JobDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';
  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';

  try {
    const res = await fetch(`${apiUrl}/public/collections/jobs/${slug}?host=${host}`, {
      headers: { 'X-Site-Host': host },
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      const job = json?.data !== undefined ? json.data : json;
      if (job) {
        return {
          title: `${job.title} | CITC Careers`,
          description: `Join CITC as ${job.title} in ${job.department}. ${job.location} | ${job.type}`,
          alternates: {
            canonical: `https://${host}/careers/${slug}`,
          },
        };
      }
    }
  } catch {
    // fallback
  }

  return {
    title: 'Careers | CITC',
  };
}

export default async function JobDetailPage({ params }: JobDetailProps) {
  const { slug } = await params;
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';

  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  let job: {
    id: string;
    title: string;
    slug: string;
    department: string;
    location: string;
    type: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    body?: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    description?: any;
    experience?: string;
    salary?: string;
  } | null = null;

  try {
    const res = await fetch(`${apiUrl}/public/collections/jobs/${slug}?host=${host}`, {
      headers: { 'X-Site-Host': host },
      next: { tags: [`site-host:${host}`, `job:${slug}`], revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      job = json?.data !== undefined ? json.data : json;
    }
  } catch {
    // network error
  }

  if (!job) {
    notFound();
  }

  const baseUrl = `https://${host}`;
  const jobSchema = buildJobPostingSchema({
    title: job.title,
    description: typeof job.description === 'string' ? job.description : `${job.title} role at CITC in ${job.department}`,
    datePosted: new Date().toISOString().split('T')[0] || '2026-01-01',
    employmentType: job.type === 'Contract' ? 'CONTRACTOR' : 'FULL_TIME',
    hiringOrgName: 'CITC – The Hub of IT',
    hiringOrgUrl: baseUrl,
    locality: job.location || 'Mohali',
    country: 'IN',
  });

  const breadcrumbsSchema = buildBreadcrumbSchema(
    [
      { name: 'Home', url: '/' },
      { name: 'Careers', url: '/careers' },
      { name: job.title, url: `/careers/${slug}` },
    ],
    baseUrl,
  );

  return (
    <div className="py-12 sm:py-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      {/* Schema.org Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jobSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsSchema) }}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
        <Link href="/" className="hover:text-blue-600 transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link href="/careers" className="hover:text-blue-600 transition-colors">Careers</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-semibold text-slate-800 line-clamp-1">{job.title}</span>
      </nav>

      {/* Header */}
      <div className="space-y-4 border-b border-slate-200 pb-8">
        <span className="text-xs font-bold uppercase tracking-widest text-[var(--color-primary,#2563eb)]">
          {job.department}
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-[var(--color-text,#0f172a)] tracking-tight">
          {job.title}
        </h1>
        <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 pt-2">
          <span className="flex items-center gap-1.5 font-medium">
            <MapPin className="w-4 h-4 text-slate-400" />
            {job.location}
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <Briefcase className="w-4 h-4 text-slate-400" />
            {job.type}
          </span>
          {job.experience && (
            <span className="flex items-center gap-1.5 font-medium">
              <Clock className="w-4 h-4 text-slate-400" />
              {job.experience} Experience
            </span>
          )}
        </div>
      </div>

      {/* Job Description Body */}
      <div className="space-y-8">
        <CitcRenderer doc={job.body || job.description} />
      </div>

      {/* Apply Section */}
      <div className="p-8 rounded-2xl bg-[var(--color-surface,#f8fafc)] border border-[var(--color-border,#e2e8f0)] space-y-4 text-center">
        <h2 className="text-xl font-bold text-[var(--color-text,#0f172a)]">Interested in this position?</h2>
        <p className="text-xs sm:text-sm text-[var(--color-text-muted,#64748b)] max-w-md mx-auto">
          Send your resume, GitHub/portfolio links, and a brief note on your technical interests.
        </p>
        <div className="pt-2">
          <CareerApplyModal jobSlug={slug} jobTitle={job.title} />
        </div>
      </div>
    </div>
  );
}

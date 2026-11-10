// apps/web/src/app/careers/page.tsx
import Link from 'next/link';
import { headers } from 'next/headers';
import { ArrowRight, Briefcase, MapPin, Building, Users } from 'lucide-react';

interface JobItem {
  id: string;
  title: string;
  slug: string;
  department: string;
  location: string;
  type: string;
  publishedAt: string;
}

export default async function CareersListingPage() {
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';

  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  let jobs: JobItem[] = [];

  try {
    const res = await fetch(`${apiUrl}/public/collections/jobs?host=${host}`, {
      headers: { 'X-Site-Host': host },
      next: { tags: [`site-host:${host}`, 'jobs'], revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      jobs = Array.isArray(json) ? json : (json?.data || []);
    }
  } catch {
    // fallback
  }

  return (
    <div className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-[var(--color-primary,#2563eb)]">
          Careers at CITC
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-[var(--color-text,#0f172a)] tracking-tight">
          Build the Systems That Power Global Enterprises
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-muted,#64748b)] leading-relaxed">
          Join an engineering-first culture where technical rigor, autonomous teams, and cutting-edge platforms are standard practice.
        </p>
      </div>

      <div className="space-y-4 max-w-4xl mx-auto">
        {jobs.map((job) => (
          <Link
            key={job.id}
            href={`/careers/${job.slug}`}
            className="group p-6 rounded-2xl bg-[var(--color-surface,#f8fafc)] border border-[var(--color-border,#e2e8f0)] hover:border-[var(--color-primary,#2563eb)] hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[var(--color-primary,#2563eb)]">
                {job.department}
              </span>
              <h2 className="text-lg font-bold text-[var(--color-text,#0f172a)] group-hover:text-[var(--color-primary,#2563eb)] transition-colors">
                {job.title}
              </h2>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--color-text-muted,#64748b)]">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {job.location}
                </span>
                <span>•</span>
                <span>{job.type}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-primary,#2563eb)] shrink-0 self-start sm:self-center">
              <span>View Role & Apply</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

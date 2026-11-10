// apps/web/src/app/portfolio/[slug]/page.tsx
import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { CitcRenderer } from '@citc/renderer';
import { ChevronRight, ArrowRight, TrendingUp, CheckCircle } from 'lucide-react';

interface ProjectDetailProps {
  params: Promise<{ slug: string }>;
}

export default async function ProjectDetailPage({ params }: ProjectDetailProps) {
  const { slug } = await params;
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';

  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  let project: {
    id: string;
    title: string;
    slug: string;
    client?: string;
    excerpt: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    challenge?: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    solution?: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    results?: any;
    metrics?: Array<{ label: string; value: string }>;
  } | null = null;

  try {
    const res = await fetch(`${apiUrl}/public/collections/projects/${slug}?host=${host}`, {
      headers: { 'X-Site-Host': host },
      next: { tags: [`site-host:${host}`, `project:${slug}`], revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      project = json?.data !== undefined ? json.data : json;
    }
  } catch {
    // network error
  }

  if (!project) {
    notFound();
  }

  return (
    <div className="py-12 sm:py-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
        <Link href="/" className="hover:text-blue-600 transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link href="/portfolio" className="hover:text-blue-600 transition-colors">Case Studies</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-semibold text-slate-800">{project.title}</span>
      </nav>

      {/* Header */}
      <div className="space-y-4 border-b border-slate-200 pb-8">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--color-primary,#2563eb)]">
          <span>Client: {project.client || 'Enterprise Partner'}</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-[var(--color-text,#0f172a)] tracking-tight">
          {project.title}
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-muted,#64748b)] leading-relaxed">
          {project.excerpt}
        </p>
      </div>

      {/* Challenge Section */}
      {project.challenge && (
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-[var(--color-text,#0f172a)] tracking-tight">
            The Architectural Challenge
          </h2>
          <CitcRenderer doc={project.challenge} />
        </section>
      )}

      {/* Solution Section */}
      {project.solution && (
        <section className="space-y-4 pt-8 border-t border-slate-200">
          <h2 className="text-2xl font-bold text-[var(--color-text,#0f172a)] tracking-tight">
            The Engineering Solution
          </h2>
          <CitcRenderer doc={project.solution} />
        </section>
      )}

      {/* Results Section */}
      {project.results && (
        <section className="space-y-4 pt-8 border-t border-slate-200">
          <h2 className="text-2xl font-bold text-[var(--color-text,#0f172a)] tracking-tight">
            Measurable Business Impact
          </h2>
          <CitcRenderer doc={project.results} />
        </section>
      )}

      {/* Call to Action */}
      <div className="mt-16 p-8 rounded-2xl bg-gradient-to-r from-blue-900 to-indigo-900 text-white text-center space-y-4 shadow-xl">
        <h3 className="text-2xl font-black">Facing Similar Engineering Challenges?</h3>
        <p className="text-sm text-slate-300 max-w-xl mx-auto">
          Our principal systems architects can evaluate your infrastructure and design a phased roadmap.
        </p>
        <div className="pt-2">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-7 py-3 rounded-lg font-bold text-xs bg-white text-slate-900 hover:bg-slate-100 shadow-md transition-all"
          >
            <span>Consult an Architect</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

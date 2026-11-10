// apps/web/src/app/portfolio/page.tsx
import Link from 'next/link';
import { headers } from 'next/headers';
import { ArrowRight, FolderKanban } from 'lucide-react';

interface ProjectItem {
  id: string;
  title: string;
  slug: string;
  client?: string;
  excerpt: string;
  metrics?: Array<{ label: string; value: string }>;
}

export default async function PortfolioListingPage() {
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';

  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  let projects: ProjectItem[] = [];

  try {
    const res = await fetch(`${apiUrl}/public/collections/projects?host=${host}`, {
      headers: { 'X-Site-Host': host },
      next: { tags: [`site-host:${host}`, 'projects'], revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      projects = Array.isArray(json) ? json : (json?.data || []);
    }
  } catch {
    // network fallback
  }

  return (
    <div className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-[var(--color-primary,#2563eb)]">
          Proven Track Record
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-[var(--color-text,#0f172a)] tracking-tight">
          Selected Client Case Studies
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-muted,#64748b)] leading-relaxed">
          Real-world architecture breakthroughs delivering high scalability, latency reduction, and measurable ROI.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {projects.map((p) => (
          <Link
            key={p.id}
            href={`/portfolio/${p.slug}`}
            className="group rounded-2xl overflow-hidden border border-[var(--color-border,#e2e8f0)] bg-[var(--color-surface,#f8fafc)] shadow-xs hover:shadow-lg transition-all flex flex-col justify-between p-6 space-y-6"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-bold text-[var(--color-primary,#2563eb)]">
                <span>{p.client || 'Enterprise Case Study'}</span>
                <FolderKanban className="w-4 h-4" />
              </div>
              <h2 className="text-xl font-bold text-[var(--color-text,#0f172a)] group-hover:text-[var(--color-primary,#2563eb)] transition-colors">
                {p.title}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--color-text-muted,#64748b)] leading-relaxed line-clamp-3">
                {p.excerpt}
              </p>
            </div>

            <div className="pt-4 border-t border-[var(--color-border,#e2e8f0)] flex items-center justify-between text-xs font-bold text-[var(--color-primary,#2563eb)]">
              <span>Read Case Study</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

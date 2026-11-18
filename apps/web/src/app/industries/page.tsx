// apps/web/src/app/industries/page.tsx
import Link from 'next/link';
import { headers } from 'next/headers';
import { ArrowRight, Building2, CheckCircle, ShieldCheck } from 'lucide-react';

interface IndustryItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  compliance?: string[];
}

export default async function IndustriesListingPage() {
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';

  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  let industries: IndustryItem[] = [];

  try {
    const res = await fetch(`${apiUrl}/public/collections/industries?host=${host}`, {
      headers: { 'X-Site-Host': host },
      next: { tags: [`site-host:${host}`, 'industries'], revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      industries = Array.isArray(json) ? json : json?.data || [];
    }
  } catch {
    // fallback gracefully
  }

  return (
    <div className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
      {/* Page Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-[var(--color-primary,#2563eb)]">
          Specialized Domains
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-[var(--color-text,#0f172a)] tracking-tight">
          Industry-Specific Digital Engineering
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-muted,#64748b)] leading-relaxed">
          Deep vertical expertise tailored to complex regulatory, compliance, and architectural demands.
        </p>
      </div>

      {/* Industries Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {industries.map((ind) => (
          <Link
            key={ind.id}
            href={`/industries/${ind.slug}`}
            className="group flex flex-col justify-between p-8 rounded-2xl bg-[var(--color-surface,#ffffff)] border border-[var(--color-border,#e2e8f0)] hover:border-[var(--color-primary,#2563eb)] hover:shadow-xl transition-all duration-300"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-[var(--color-primary,#2563eb)] flex items-center justify-center group-hover:scale-110 transition-transform">
                <Building2 className="w-6 h-6" />
              </div>

              <h2 className="text-xl font-bold text-[var(--color-text,#0f172a)] group-hover:text-[var(--color-primary,#2563eb)] transition-colors">
                {ind.title}
              </h2>

              <p className="text-sm text-[var(--color-text-muted,#64748b)] leading-relaxed line-clamp-3">
                {ind.excerpt}
              </p>
            </div>

            <div className="pt-6 mt-6 border-t border-[var(--color-border,#e2e8f0)] flex items-center justify-between text-xs font-bold text-[var(--color-primary,#2563eb)]">
              <span>Explore Architecture & Compliance</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}


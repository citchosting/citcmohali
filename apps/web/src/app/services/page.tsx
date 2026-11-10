// apps/web/src/app/services/page.tsx
import Link from 'next/link';
import { headers } from 'next/headers';
import { ArrowRight, Briefcase, CheckCircle, ShieldCheck } from 'lucide-react';

interface ServiceItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  icon?: string;
  features?: string[];
}

export default async function ServicesListingPage() {
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';

  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  let services: ServiceItem[] = [];

  try {
    const res = await fetch(`${apiUrl}/public/collections/services?host=${host}`, {
      headers: { 'X-Site-Host': host },
      next: { tags: [`site-host:${host}`, 'services'], revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      services = Array.isArray(json) ? json : (json?.data || []);
    }
  } catch {
    // fallback gracefully
  }

  return (
    <div className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
      {/* Page Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-[var(--color-primary,#2563eb)]">
          Engineering Capabilities
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-[var(--color-text,#0f172a)] tracking-tight">
          Enterprise Technology Solutions
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-muted,#64748b)] leading-relaxed">
          From mission-critical cloud migrations to bespoke AI platforms, we architect resilient
          infrastructure built for enterprise scale.
        </p>
      </div>

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {services.map((item) => (
          <Link
            key={item.id}
            href={`/services/${item.slug}`}
            className="group p-8 rounded-2xl bg-[var(--color-surface,#f8fafc)] border border-[var(--color-border,#e2e8f0)] hover:border-[var(--color-primary,#2563eb)] hover:shadow-lg transition-all flex flex-col justify-between space-y-6"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[var(--color-primary-subtle,#eff6ff)] text-[var(--color-primary,#2563eb)] flex items-center justify-center font-bold">
                <Briefcase className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-[var(--color-text,#0f172a)] group-hover:text-[var(--color-primary,#2563eb)] transition-colors">
                {item.title}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--color-text-muted,#64748b)] leading-relaxed line-clamp-3">
                {item.excerpt}
              </p>
            </div>

            <div className="pt-4 border-t border-[var(--color-border,#e2e8f0)] flex items-center justify-between text-xs font-bold text-[var(--color-primary,#2563eb)]">
              <span>Explore Capability</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

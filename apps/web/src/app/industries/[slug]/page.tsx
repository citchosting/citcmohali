// apps/web/src/app/industries/[slug]/page.tsx
import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { CitcRenderer } from '@citc/renderer';
import { ChevronRight, Building2, ArrowRight } from 'lucide-react';

interface IndustryDetailProps {
  params: Promise<{ slug: string }>;
}

export default async function IndustryDetailPage({ params }: IndustryDetailProps) {
  const { slug } = await params;
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';

  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  let industry: {
    id: string;
    title: string;
    slug: string;
    excerpt: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    body: any;
  } | null = null;

  try {
    const res = await fetch(`${apiUrl}/public/collections/industries/${slug}?host=${host}`, {
      headers: { 'X-Site-Host': host },
      next: { tags: [`site-host:${host}`, `industry:${slug}`], revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      industry = json?.data !== undefined ? json.data : json;
    }
  } catch {
    // network error
  }

  if (!industry) {
    notFound();
  }

  return (
    <div className="py-12 sm:py-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
        <Link href="/" className="hover:text-blue-600 transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-semibold text-slate-800">{industry.title}</span>
      </nav>

      {/* Header */}
      <div className="space-y-4 border-b border-slate-200 pb-8">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--color-primary,#2563eb)]">
          <Building2 className="w-4 h-4" />
          <span>Industry Solutions</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-[var(--color-text,#0f172a)] tracking-tight">
          {industry.title}
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-muted,#64748b)] leading-relaxed">
          {industry.excerpt}
        </p>
      </div>

      {/* Main Content Body */}
      <div className="space-y-8">
        <CitcRenderer doc={industry.body} />
      </div>

      {/* CTA Box */}
      <div className="p-8 rounded-2xl bg-gradient-to-r from-blue-900 to-indigo-900 text-white text-center space-y-4 shadow-xl">
        <h3 className="text-2xl font-black">Transforming {industry.title}</h3>
        <p className="text-sm text-slate-300 max-w-xl mx-auto">
          Speak with our industry practice leads to review domain architecture patterns and security compliance.
        </p>
        <div className="pt-2">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-7 py-3 rounded-lg font-bold text-xs bg-white text-slate-900 hover:bg-slate-100 shadow-md transition-all"
          >
            <span>Consult Domain Experts</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

// apps/web/src/app/services/[slug]/page.tsx
import Link from 'next/link';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { CitcRenderer } from '@citc/renderer';
import { ChevronRight, CheckCircle2, HelpCircle, ArrowRight } from 'lucide-react';
import { buildServiceSchema, buildBreadcrumbSchema } from '@citc/shared';

interface ServiceDetailProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ServiceDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';
  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';

  try {
    const res = await fetch(`${apiUrl}/public/collections/services/${slug}?host=${host}`, {
      headers: { 'X-Site-Host': host },
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      const service = json?.data?.service || json?.service;
      if (service) {
        return {
          title: `${service.title} | CITC Enterprise Services`,
          description: service.excerpt || `Enterprise ${service.title} consulting and digital engineering by CITC.`,
          alternates: {
            canonical: `https://${host}/services/${slug}`,
          },
        };
      }
    }
  } catch {
    // fallback
  }

  return {
    title: 'Service | CITC',
  };
}

export default async function ServiceDetailPage({ params }: ServiceDetailProps) {
  const { slug } = await params;
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';

  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  let data: {
    service: {
      id: string;
      title: string;
      slug: string;
      excerpt: string;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      body: any;
      features?: string[];
    };
    faqs?: Array<{ id: string; question: string; answer: unknown }>;
  } | null = null;

  try {
    const res = await fetch(`${apiUrl}/public/collections/services/${slug}?host=${host}`, {
      headers: { 'X-Site-Host': host },
      next: { tags: [`site-host:${host}`, `service:${slug}`], revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      data = json?.data !== undefined ? json.data : json;
    }
  } catch {
    // network error
  }

  if (!data?.service) {
    notFound();
  }

  const { service, faqs } = data;

  const baseUrl = `https://${host}`;
  const serviceSchema = buildServiceSchema({
    name: service.title,
    description: service.excerpt,
    providerName: 'CITC',
    providerUrl: baseUrl,
    url: `${baseUrl}/services/${slug}`,
  });

  const breadcrumbsSchema = buildBreadcrumbSchema(
    [
      { name: 'Home', url: '/' },
      { name: 'Services', url: '/services' },
      { name: service.title, url: `/services/${slug}` },
    ],
    baseUrl,
  );

  return (
    <div className="py-12 sm:py-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      {/* Schema.org Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsSchema) }}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
        <Link href="/" className="hover:text-blue-600 transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link href="/services" className="hover:text-blue-600 transition-colors">Services</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-semibold text-slate-800">{service.title}</span>
      </nav>

      {/* Hero Header */}
      <div className="space-y-4 border-b border-slate-200 pb-8">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[var(--color-text,#0f172a)] tracking-tight">
          {service.title}
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-muted,#64748b)] leading-relaxed">
          {service.excerpt}
        </p>
      </div>

      {/* Main Content & Features Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
        {/* Main Rich Text Body */}
        <div className="lg:col-span-2 space-y-8">
          <CitcRenderer doc={service.body} />
        </div>

        {/* Sticky Sidebar / Features Card */}
        <div className="lg:col-span-1 space-y-6 lg:sticky lg:top-24">
          <div className="p-6 rounded-2xl bg-[var(--color-surface,#f8fafc)] border border-[var(--color-border,#e2e8f0)] space-y-5 shadow-xs">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--color-text,#0f172a)]">
              Core Capabilities
            </h3>
            <ul className="space-y-3 text-xs text-slate-700">
              {(service.features || [
                'Architecture Design & Audit',
                'Production Deployment SLAs',
                'SOC 2 & ISO Compliance',
                '24/7 Managed Operations',
              ]).map((feat, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <div className="pt-4 border-t border-slate-200">
              <Link
                href="/contact"
                className="w-full py-3 rounded-lg bg-[var(--color-primary,#2563eb)] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition-all text-center"
              >
                <span>Request Architecture Review</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* FAQs Section */}
      {faqs && faqs.length > 0 && (
        <div className="pt-12 border-t border-slate-200 space-y-6">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.id}
                className="group rounded-xl border border-slate-200 bg-white p-5 open:bg-slate-50 transition-colors"
              >
                <summary className="font-bold text-sm text-slate-900 cursor-pointer list-none flex items-center justify-between">
                  <span>{faq.question}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-open:rotate-90 transition-transform" />
                </summary>
                <div className="pt-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  <CitcRenderer doc={faq.answer as never} />
                </div>
              </details>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

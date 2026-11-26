// apps/web/src/app/page.tsx
import Link from 'next/link';
import { headers } from 'next/headers';
import { getSiteContext } from '@/lib/site-context';
import { fetchPublic } from '@/lib/public-collections';
import { PageSectionsRenderer } from '@citc/sections';
import type { SectionInstance } from '@citc/shared';

interface SearchParams {
  preview?: string;
  token?: string;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>;
}) {
  const params = searchParams ? await searchParams : {};
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';

  // Check if a published homepage with sections exists in the database
  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  let pageData: { id: string; title: string; slug: string; sections?: SectionInstance[]; isPreview?: boolean } | null = null;

  try {
    const url = new URL(`${apiUrl}/public/page`);
    url.searchParams.set('host', host);
    url.searchParams.set('slug', 'home');
    if (params.token) url.searchParams.set('previewToken', params.token);

    const res = await fetch(url.toString(), {
      headers: { 'X-Site-Host': host },
      next: {
        tags: [`site-host:${host}`, 'page:home'],
        revalidate: 3600,
      },
    });

    if (res.ok) {
      const json = await res.json();
      pageData = json.page;
    }
  } catch {
    // Fail soft and render fallback
  }

  // If page has configured modular sections, hydrate centre sections & render dynamically
  if (pageData && pageData.sections && pageData.sections.length > 0) {
    const [ctx, subjects, courses, batches, events, placements, reviews] = await Promise.all([
      getSiteContext(),
      fetchPublic<unknown[]>('/public/collections/courses?grouped=true', []),
      fetchPublic<unknown[]>('/public/collections/courses', []),
      fetchPublic<unknown[]>('/public/collections/batches', []),
      fetchPublic<unknown[]>('/public/collections/events', []),
      fetchPublic<{ stats: unknown[]; stories: unknown[]; partners: unknown[] }>('/public/collections/placements', {
        stats: [],
        stories: [],
        partners: [],
      }),
      fetchPublic<unknown[]>('/public/collections/reviews', []),
    ]);

    const hydratedSections = pageData.sections.map((sec) => {
      const content = { ...(sec.content as Record<string, unknown>), centreContext: ctx.centre };
      if (sec.type === 'hero' && sec.variant === 'with-counselling-form') {
        return { ...sec, content, resolvedData: { courses } };
      }
      if (sec.type === 'courses-by-subject') {
        return { ...sec, content, resolvedData: { subjects, courses } };
      }
      if (sec.type === 'results') {
        return { ...sec, content, resolvedData: placements };
      }
      if (sec.type === 'reviews') {
        return { ...sec, content, resolvedData: reviews };
      }
      if (sec.type === 'upcoming-batches') {
        return { ...sec, content, resolvedData: { batches, events } };
      }
      return { ...sec, content };
    });

    return (
      <main className="min-h-screen">
        {pageData.isPreview && (
          <div className="bg-amber-400 text-slate-900 text-xs font-bold text-center py-2 px-4 shadow-sm sticky top-0 z-50">
            ⚠️ Live Draft Preview Mode — Displaying Unpublished Working Draft
          </div>
        )}
        <PageSectionsRenderer sections={hydratedSections} />
      </main>
    );
  }

  // Fallback rich landing page if homepage sections are not yet built
  const { site, theme, settings } = await getSiteContext();

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 lg:py-32 bg-[var(--color-surface)] border-b border-[var(--color-border)]">
        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(ellipse_at_top,_var(--color-primary)_0%,_transparent_70%)]" />

        <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8 text-center max-w-4xl">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-[var(--color-primary-subtle)] text-[var(--color-primary)] border border-[var(--color-primary-subtle)] mb-6">
            <span>✨</span>
            <span>{site.name} • Active Theme: {theme.name}</span>
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[var(--color-text)] mb-6">
            Architecting High-Impact Digital Solutions
          </h1>

          {/* Subtitle */}
          <p className="text-lg sm:text-xl text-[var(--color-text-muted)] mb-10 max-w-2xl mx-auto leading-relaxed">
            {settings.general?.tagline ||
              'Empowering global enterprises with bespoke software, cloud platforms, and transformative digital experiences.'}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/contact"
              className="w-full sm:w-auto px-8 py-3.5 rounded-[var(--radius-button)] font-medium bg-[var(--color-primary)] text-[var(--color-primary-contrast)] shadow-[var(--shadow-md)] hover:opacity-95 transition-all text-center"
            >
              Get in Touch
            </Link>
            <Link
              href="/services"
              className="w-full sm:w-auto px-8 py-3.5 rounded-[var(--radius-button)] font-medium bg-[var(--color-surface-hover)] text-[var(--color-text)] border border-[var(--color-border)] hover:bg-[var(--color-border)] transition-all text-center"
            >
              Explore Capabilities
            </Link>
          </div>
        </div>
      </section>

      {/* Feature / Value Pillars */}
      <section className="py-16 sm:py-24 bg-[var(--color-background)]">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-[var(--color-text)] mb-4">
              Built for Scale, Reliability & Innovation
            </h2>
            <p className="text-[var(--color-text-muted)]">
              Discover how CITC transforms enterprise operational efficiency through technology excellence.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)] transition-all">
              <div className="w-12 h-12 rounded-[var(--radius-md)] bg-[var(--color-primary-subtle)] text-[var(--color-primary)] flex items-center justify-center font-bold text-xl mb-6">
                ⚡
              </div>
              <h3 className="text-xl font-semibold text-[var(--color-text)] mb-3">
                Cloud & Modern Engineering
              </h3>
              <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                Resilient microservices, cloud-native deployments, and modern CI/CD automation built to handle mission-critical workloads.
              </p>
            </div>

            <div className="p-8 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)] transition-all">
              <div className="w-12 h-12 rounded-[var(--radius-md)] bg-[var(--color-primary-subtle)] text-[var(--color-primary)] flex items-center justify-center font-bold text-xl mb-6">
                🛡️
              </div>
              <h3 className="text-xl font-semibold text-[var(--color-text)] mb-3">
                Enterprise Security & Compliance
              </h3>
              <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                Zero-trust architectures, end-to-end data encryption, and stringent adherence to international regulatory standards.
              </p>
            </div>

            <div className="p-8 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)] transition-all">
              <div className="w-12 h-12 rounded-[var(--radius-md)] bg-[var(--color-primary-subtle)] text-[var(--color-primary)] flex items-center justify-center font-bold text-xl mb-6">
                🎯
              </div>
              <h3 className="text-xl font-semibold text-[var(--color-text)] mb-3">
                AI & Intelligent Automation
              </h3>
              <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                Accelerate decision making with custom predictive pipelines, conversational AI assistants, and intelligent workflow tools.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

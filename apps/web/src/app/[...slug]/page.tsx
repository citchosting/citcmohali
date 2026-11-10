// apps/web/src/app/[...slug]/page.tsx
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { PageSectionsRenderer } from '@citc/sections';
import type { SectionInstance } from '@citc/shared';

interface PageProps {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<{ preview?: string; token?: string }>;
}

export default async function DynamicSlugPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { token } = await searchParams;

  const slugPath = slug.join('/');
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';

  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  const url = new URL(`${apiUrl}/public/page`);
  url.searchParams.set('host', host);
  url.searchParams.set('slug', slugPath);
  if (token) url.searchParams.set('previewToken', token);

  let pageData: { id: string; title: string; slug: string; sections?: SectionInstance[]; isPreview?: boolean } | null = null;
  try {
    const res = await fetch(url.toString(), {
      headers: { 'X-Site-Host': host },
      next: {
        tags: [`site-host:${host}`, `page:${slugPath}`],
        revalidate: 3600,
      },
    });

    if (res.ok) {
      const data = await res.json();
      pageData = data.page;
    }
  } catch {
    // network or API error
  }

  if (!pageData) {
    notFound();
  }

  return (
    <main className="min-h-screen">
      {pageData.isPreview && (
        <div className="bg-amber-400 text-slate-900 text-xs font-bold text-center py-2 px-4 shadow-sm sticky top-0 z-50">
          ⚠️ Live Draft Preview Mode — Displaying Unpublished Working Draft
        </div>
      )}
      <PageSectionsRenderer sections={pageData.sections || []} />
    </main>
  );
}

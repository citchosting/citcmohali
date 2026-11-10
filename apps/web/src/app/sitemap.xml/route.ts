// apps/web/src/app/sitemap.xml/route.ts
import { headers } from 'next/headers';

export async function GET() {
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost:3000';
  const cleanHost = host.split(':')[0] || 'localhost';
  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';

  let sitemapData: {
    isPrimary: boolean;
    items: Array<{
      path: string;
      lastmod: string;
      changefreq: string;
      priority: number;
    }>;
  } = {
    isPrimary: true,
    items: [],
  };

  try {
    const res = await fetch(`${apiUrl}/public/sitemap-data?host=${cleanHost}`, {
      headers: { 'X-Site-Host': cleanHost },
      cache: 'no-store',
    });
    if (res.ok) {
      sitemapData = await res.json();
    }
  } catch {
    // fallback
  }

  const protocol = cleanHost.includes('localhost') ? 'http' : 'https';
  const siteUrl = `${protocol}://${host}`;

  // If this is a secondary / staging domain and disallows indexing, return empty sitemap
  if (!sitemapData.isPrimary) {
    const emptySitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
</urlset>`;
    return new Response(emptySitemap, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  const urlElements = sitemapData.items
    .map(
      (item) => `  <url>
    <loc>${siteUrl}${item.path}</loc>
    <lastmod>${item.lastmod}</lastmod>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority.toFixed(1)}</priority>
  </url>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlElements}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}

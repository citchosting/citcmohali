// apps/web/src/app/feed.xml/route.ts
import { headers } from 'next/headers';

export async function GET() {
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost:3000';
  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';

  let posts: Array<{
    id: string;
    title: string;
    slug: string;
    excerpt: string;
    publishedAt: string;
  }> = [];

  try {
    const res = await fetch(`${apiUrl}/public/collections/posts?host=${host}`);
    if (res.ok) {
      const json = await res.json();
      posts = Array.isArray(json) ? json : (json?.data || []);
    }
  } catch {
    // fallback
  }

  const siteUrl = `https://${host}`;

  const rssItems = posts
    .map(
      (p) => `
    <item>
      <title><![CDATA[${p.title}]]></title>
      <link>${siteUrl}/blog/${p.slug}</link>
      <guid>${siteUrl}/blog/${p.slug}</guid>
      <pubDate>${new Date(p.publishedAt || Date.now()).toUTCString()}</pubDate>
      <description><![CDATA[${p.excerpt}]]></description>
    </item>`,
    )
    .join('');

  const rss = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>CITC Sapphire — Engineering &amp; IT Insights</title>
    <link>${siteUrl}</link>
    <description>Enterprise IT, cloud architectures, and digital platform engineering.</description>
    <language>en-US</language>
    <atom:link href="${siteUrl}/feed.xml" rel="self" type="application/rss+xml" />
    ${rssItems}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

// apps/web/src/app/robots.txt/route.ts
import { headers } from 'next/headers';

export async function GET() {
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost:3000';
  const cleanHost = host.split(':')[0] || 'localhost';
  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';

  let config: {
    isPrimary: boolean;
    disallowAll: boolean;
    aiCrawlers: Record<string, boolean>;
    customRules: string;
    sitemapUrl?: string;
  } = {
    isPrimary: true,
    disallowAll: false,
    aiCrawlers: {
      GPTBot: true,
      'OAI-SearchBot': true,
      'ChatGPT-User': true,
      ClaudeBot: true,
      'Claude-SearchBot': true,
      PerplexityBot: true,
      'Google-Extended': true,
      'Applebot-Extended': true,
      CCBot: false,
      Bytespider: false,
    },
    customRules: '',
    sitemapUrl: undefined,
  };

  try {
    const res = await fetch(`${apiUrl}/public/robots-config?host=${cleanHost}`, {
      headers: { 'X-Site-Host': cleanHost },
      cache: 'no-store',
    });
    if (res.ok) {
      config = await res.json();
    }
  } catch {
    // fallback
  }

  // Acceptance requirement: A non-primary domain or staging serves Disallow: /
  if (config.disallowAll || !config.isPrimary) {
    const disallowAllRobots = `# Secondary or staging domain - do not index\nUser-agent: *\nDisallow: /\n`;
    return new Response(disallowAllRobots, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  const protocol = cleanHost.includes('localhost') ? 'http' : 'https';
  const sitemapUrl = config.sitemapUrl || `${protocol}://${host}/sitemap.xml`;

  const lines: string[] = [];

  // General crawlers
  lines.push('User-agent: *');
  lines.push('Allow: /');
  lines.push('Disallow: /api/');
  lines.push('Disallow: /admin/');
  lines.push('Disallow: /search?');
  lines.push('Disallow: /*preview=true');
  lines.push('');

  // AI crawlers directives
  if (config.aiCrawlers) {
    lines.push('# Generative Engine & AI Search Crawlers');
    for (const [bot, allowed] of Object.entries(config.aiCrawlers)) {
      lines.push(`User-agent: ${bot}`);
      if (allowed) {
        lines.push('Allow: /');
      } else {
        lines.push('Disallow: /');
      }
      lines.push('');
    }
  }

  // Custom rules from admin
  if (config.customRules && config.customRules.trim() !== '') {
    lines.push('# Custom Admin Directives');
    lines.push(config.customRules.trim());
    lines.push('');
  }

  // Sitemap
  lines.push(`Sitemap: ${sitemapUrl}`);

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

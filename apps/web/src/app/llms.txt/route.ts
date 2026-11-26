// apps/web/src/app/llms.txt/route.ts
import { headers } from 'next/headers';
import { getSiteContext } from '@/lib/site-context';
import { fetchPublic } from '@/lib/public-collections';

export async function GET() {
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost:3000';
  const cleanHost = host.split(':')[0] || 'localhost';
  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';

  let llmsTxt = `# CITC – The Hub of IT\n> Enterprise software engineering, cloud architecture, and AI platform consulting.\n`;

  try {
    const [res, ctx, courses] = await Promise.all([
      fetch(`${apiUrl}/public/llms-data?host=${cleanHost}`, {
        headers: { 'X-Site-Host': cleanHost },
        cache: 'no-store',
      }),
      getSiteContext(),
      fetchPublic<Array<{ title: string; duration: string; feeFrom: number; slug: string; subject?: { slug: string } }>>('/public/collections/courses', []),
    ]);
    if (res.ok) {
      const data = await res.json();
      if (data?.llmsTxt) {
        llmsTxt = data.llmsTxt;
      }
    }
    if (ctx.centre?.profile) {
      const p = ctx.centre.profile;
      const addr = [p.address?.street, p.address?.area, p.address?.city, p.address?.state, p.address?.pin]
        .filter(Boolean)
        .join(', ');
      llmsTxt += `\n\n## Centre Facts (${p.fullName || p.name})\n`;
      if (p.shortDescription) llmsTxt += `- Summary: ${p.shortDescription}\n`;
      if (addr) llmsTxt += `- Address: ${addr}\n`;
      if (p.phones?.[0]) llmsTxt += `- Phone: ${p.phones[0]}\n`;
      if (p.runBy?.name) llmsTxt += `- Run by: ${p.runBy.name} (${p.runBy.designation || 'Centre Head'})\n`;
      if (courses.length > 0) {
        llmsTxt += `\n### Courses\n`;
        for (const c of courses) {
          llmsTxt += `- ${c.title}: ${c.duration}, Fees from ₹${c.feeFrom} (/courses/${c.subject?.slug || 'general'}/${c.slug})\n`;
        }
      }
    }
  } catch {
    // fallback
  }

  return new Response(llmsTxt, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
    },
  });
}

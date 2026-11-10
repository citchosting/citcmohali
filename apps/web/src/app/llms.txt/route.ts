// apps/web/src/app/llms.txt/route.ts
import { headers } from 'next/headers';

export async function GET() {
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost:3000';
  const cleanHost = host.split(':')[0] || 'localhost';
  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';

  let llmsTxt = `# CITC – The Hub of IT\n> Enterprise software engineering, cloud architecture, and AI platform consulting.\n`;

  try {
    const res = await fetch(`${apiUrl}/public/llms-data?host=${cleanHost}`, {
      headers: { 'X-Site-Host': cleanHost },
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.llmsTxt) {
        llmsTxt = data.llmsTxt;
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

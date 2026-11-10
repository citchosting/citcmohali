// apps/web/src/app/llms-full.txt/route.ts
import { headers } from 'next/headers';

export async function GET() {
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost:3000';
  const cleanHost = host.split(':')[0] || 'localhost';
  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';

  let llmsFullTxt = `# CITC – The Hub of IT — Comprehensive Knowledge Base\n`;

  try {
    const res = await fetch(`${apiUrl}/public/llms-data?host=${cleanHost}`, {
      headers: { 'X-Site-Host': cleanHost },
      next: { revalidate: 60 },
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.llmsFullTxt) {
        llmsFullTxt = data.llmsFullTxt;
      }
    }
  } catch {
    // fallback
  }

  return new Response(llmsFullTxt, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
    },
  });
}


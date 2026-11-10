// apps/web/src/middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const host = request.headers.get('host') || 'localhost';
  const pathname = request.nextUrl.pathname;

  // Clone headers so we can append x-site-host
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-site-host', host);

  // Skip static files, api routes, and Next.js internals
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/uploads') ||
    pathname.includes('.')
  ) {
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // Trailing slash normalization (redirect /path/ -> /path)
  if (pathname.length > 1 && pathname.endsWith('/')) {
    const cleanUrl = new URL(request.url);
    cleanUrl.pathname = pathname.slice(0, -1);
    return NextResponse.redirect(cleanUrl, 308);
  }

  // Check for redirects from API
  try {
    const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
    const redirectRes = await fetch(
      `${apiUrl}/public/redirect?host=${encodeURIComponent(host)}&path=${encodeURIComponent(pathname)}`,
      {
        headers: {
          'X-Site-Host': host,
        },
        next: { revalidate: 60 },
      },
    );

    if (redirectRes.ok) {
      const redirectData = (await redirectRes.json()) as { to: string; code: number } | null;
      if (redirectData && redirectData.to) {
        const destination = redirectData.to.startsWith('http')
          ? redirectData.to
          : new URL(redirectData.to, request.url).toString();
        return NextResponse.redirect(destination, redirectData.code || 301);
      }
    }
  } catch {
    // Fail soft if API is unreachable or redirect check fails
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};


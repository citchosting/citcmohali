// apps/web/src/app/api/revalidate/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { revalidateTag, revalidatePath } from 'next/cache';
import { loadConfig } from '@citc/config';

export async function POST(req: NextRequest) {
  const config = loadConfig();
  const secretHeader =
    req.headers.get('x-revalidate-secret') ||
    req.headers.get('authorization')?.replace('Bearer ', '');

  if (!secretHeader || secretHeader !== config.REVALIDATE_SECRET) {
    return NextResponse.json(
      { error: 'Unauthorized: Invalid revalidation secret' },
      { status: 401 },
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const tags: string[] = Array.isArray(body.tags) ? body.tags : [];
    const path: string | undefined = body.path;

    for (const tag of tags) {
      revalidateTag(tag);
    }

    if (path) {
      revalidatePath(path);
    }

    return NextResponse.json({
      revalidated: true,
      tags,
      path,
      now: Date.now(),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: 'Failed to revalidate', details: String(err) },
      { status: 500 },
    );
  }
}


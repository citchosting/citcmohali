// apps/web/src/app/gallery/page.tsx
import React from 'react';
import { fetchPublic } from '@/lib/public-collections';

export default async function GalleryPage() {
  const albums = await fetchPublic<
    Array<{ id: string; title: string; slug: string; items: Array<{ mediaId: string; caption?: string }> }>
  >('/public/collections/gallery', []);

  return (
    <div className="container-custom py-12 space-y-8">
      <div className="space-y-2 max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text)]">Campus &amp; Lab Gallery</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Classrooms, computer labs, workshops, and student project demos.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {albums.map((al) => (
          <div key={al.id} className="p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] space-y-2">
            <h2 className="text-lg font-bold text-[var(--color-text)]">{al.title}</h2>
            <p className="text-xs text-[var(--color-text-muted)]">{al.items?.length || 0} photos</p>
          </div>
        ))}
      </div>
    </div>
  );
}


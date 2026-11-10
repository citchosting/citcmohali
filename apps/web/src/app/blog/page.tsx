// apps/web/src/app/blog/page.tsx
import Link from 'next/link';
import { headers } from 'next/headers';
import { ArrowRight, Newspaper, Clock, Calendar } from 'lucide-react';

interface PostItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  readingTime: number;
  publishedAt: string;
}

export default async function BlogListingPage({
  searchParams,
}: {
  searchParams?: Promise<{ search?: string; category?: string }>;
}) {
  const params = searchParams ? await searchParams : {};
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';

  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  let posts: PostItem[] = [];

  try {
    const url = new URL(`${apiUrl}/public/collections/posts`);
    url.searchParams.set('host', host);
    if (params.search) url.searchParams.set('search', params.search);
    if (params.category) url.searchParams.set('category', params.category);

    const res = await fetch(url.toString(), {
      headers: { 'X-Site-Host': host },
      next: { tags: [`site-host:${host}`, 'posts'], revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      posts = Array.isArray(json) ? json : (json?.data || []);
    }
  } catch {
    // fallback
  }

  return (
    <div className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-[var(--color-primary,#2563eb)]">
          Engineering & Insights
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-[var(--color-text,#0f172a)] tracking-tight">
          CITC Sapphire Insights
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-muted,#64748b)] leading-relaxed">
          In-depth technical architecture breakdowns, cloud engineering best practices, and enterprise IT analysis.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {posts.map((post) => (
          <Link
            key={post.id}
            href={`/blog/${post.slug}`}
            className="group rounded-2xl overflow-hidden border border-[var(--color-border,#e2e8f0)] bg-[var(--color-surface,#f8fafc)] shadow-xs hover:shadow-lg transition-all flex flex-col justify-between p-6 space-y-6"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[var(--color-text-muted,#64748b)]">
                <span className="flex items-center gap-1 font-semibold text-[var(--color-primary,#2563eb)]">
                  <Clock className="w-3.5 h-3.5" />
                  ~{post.readingTime || 3} min read
                </span>
                <span>
                  {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent'}
                </span>
              </div>
              <h2 className="text-xl font-bold text-[var(--color-text,#0f172a)] group-hover:text-[var(--color-primary,#2563eb)] transition-colors">
                {post.title}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--color-text-muted,#64748b)] leading-relaxed line-clamp-3">
                {post.excerpt}
              </p>
            </div>

            <div className="pt-4 border-t border-[var(--color-border,#e2e8f0)] flex items-center justify-between text-xs font-bold text-[var(--color-primary,#2563eb)]">
              <span>Read Full Article</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

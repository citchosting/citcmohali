// apps/web/src/app/blog/[slug]/page.tsx
import Link from 'next/link';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { CitcRenderer, extractTOC } from '@citc/renderer';
import { ChevronRight, Clock, Calendar, User, Share2, ArrowRight } from 'lucide-react';
import { buildBlogPostingSchema, buildBreadcrumbSchema } from '@citc/shared';

interface PostDetailProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PostDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';
  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';

  try {
    const res = await fetch(`${apiUrl}/public/collections/posts/${slug}?host=${host}`, {
      headers: { 'X-Site-Host': host },
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      const post = json?.data?.post || json?.post;
      if (post) {
        return {
          title: `${post.title} | CITC Insights`,
          description: post.excerpt || `Read ${post.title} on CITC Engineering Insights.`,
          alternates: {
            canonical: `https://${host}/blog/${slug}`,
          },
          openGraph: {
            title: post.title,
            description: post.excerpt,
            type: 'article',
            publishedTime: post.publishedAt,
          },
        };
      }
    }
  } catch {
    // fallback
  }

  return {
    title: 'Insights | CITC',
  };
}

export default async function BlogPostDetailPage({ params }: PostDetailProps) {
  const { slug } = await params;
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';

  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  let data: {
    post: {
      id: string;
      title: string;
      slug: string;
      excerpt: string;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      body: any;
      readingTime: number;
      publishedAt: string;
    };
    author?: { id: string; name: string; authorProfile?: unknown };
    relatedPosts?: Array<{
      id: string;
      title: string;
      slug: string;
      excerpt: string;
      readingTime: number;
    }>;
  } | null = null;

  try {
    const res = await fetch(`${apiUrl}/public/collections/posts/${slug}?host=${host}`, {
      headers: { 'X-Site-Host': host },
      next: { tags: [`site-host:${host}`, `post:${slug}`], revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      data = json?.data !== undefined ? json.data : json;
    }
  } catch {
    // network error
  }

  if (!data?.post) {
    notFound();
  }

  const { post, author, relatedPosts } = data;
  const toc = extractTOC(post.body);

  const baseUrl = `https://${host}`;
  const blogSchema = buildBlogPostingSchema({
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt || new Date().toISOString(),
    authorName: author?.name || 'CITC Engineering Team',
    authorUrl: `${baseUrl}/team`,
    publisherName: 'CITC – The Hub of IT',
    publisherUrl: baseUrl,
    url: `${baseUrl}/blog/${slug}`,
  });

  const breadcrumbsSchema = buildBreadcrumbSchema(
    [
      { name: 'Home', url: '/' },
      { name: 'Insights', url: '/blog' },
      { name: post.title, url: `/blog/${slug}` },
    ],
    baseUrl,
  );

  return (
    <div className="py-12 sm:py-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      {/* Schema.org Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsSchema) }}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
        <Link href="/" className="hover:text-blue-600 transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link href="/blog" className="hover:text-blue-600 transition-colors">Insights</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-semibold text-slate-800 line-clamp-1">{post.title}</span>
      </nav>

      {/* Header */}
      <div className="space-y-4 border-b border-slate-200 pb-8">
        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--color-text-muted,#64748b)]">
          <span className="flex items-center gap-1 font-semibold text-[var(--color-primary,#2563eb)]">
            <Clock className="w-3.5 h-3.5" />
            ~{post.readingTime || 3} min read
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {post.publishedAt
              ? new Date(post.publishedAt).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })
              : 'Recent'}
          </span>
          {author && (
            <>
              <span>•</span>
              <span className="flex items-center gap-1 font-medium text-slate-800">
                <User className="w-3.5 h-3.5" />
                By {author.name}
              </span>
            </>
          )}
        </div>

        <h1 className="text-3xl sm:text-5xl font-black text-[var(--color-text,#0f172a)] tracking-tight leading-tight">
          {post.title}
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-muted,#64748b)] leading-relaxed">
          {post.excerpt}
        </p>
      </div>

      {/* Layout with Table of Contents */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-12 items-start">
        {/* Main Article Content */}
        <div className="lg:col-span-3 space-y-8">
          <CitcRenderer doc={post.body} />
        </div>

        {/* Sidebar with Table of Contents */}
        {toc.length > 0 && (
          <div className="lg:col-span-1 space-y-6 lg:sticky lg:top-24 hidden lg:block">
            <div className="p-5 rounded-xl border border-slate-200 bg-[var(--color-surface,#f8fafc)] space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text,#0f172a)]">
                Table of Contents
              </h3>
              <ul className="space-y-2 text-xs">
                {toc.map((item) => (
                  <li
                    key={item.id}
                    className={`leading-snug ${
                      item.level === 3 ? 'pl-3 text-slate-500' : 'font-semibold text-slate-700'
                    }`}
                  >
                    <a
                      href={`#${item.id}`}
                      className="hover:text-[var(--color-primary,#2563eb)] transition-colors block line-clamp-1"
                    >
                      {item.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Related Posts */}
      {relatedPosts && relatedPosts.length > 0 && (
        <div className="pt-16 border-t border-slate-200 space-y-8">
          <h2 className="text-2xl font-bold text-[var(--color-text,#0f172a)] tracking-tight">
            Related Engineering Insights
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedPosts.map((rel) => (
              <Link
                key={rel.id}
                href={`/blog/${rel.slug}`}
                className="group p-5 rounded-xl border border-slate-200 bg-[var(--color-surface,#f8fafc)] hover:border-blue-500 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <span className="text-[11px] font-semibold text-blue-600">
                    ~{rel.readingTime || 3} min read
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                    {rel.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2">{rel.excerpt}</p>
                </div>
                <div className="flex items-center gap-1 text-xs font-bold text-blue-600">
                  <span>Read Article</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// apps/web/src/app/search/page.tsx
import Link from 'next/link';
import { headers } from 'next/headers';
import { Search as SearchIcon, ArrowRight, FileText } from 'lucide-react';

interface SearchResult {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  type: string;
  url: string;
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const params = searchParams ? await searchParams : {};
  const query = params.q?.trim() || '';
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';

  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  let results: SearchResult[] = [];

  if (query.length >= 2) {
    try {
      const res = await fetch(`${apiUrl}/public/search?q=${encodeURIComponent(query)}&host=${host}`, {
        headers: { 'X-Site-Host': host },
      });
      if (res.ok) {
        const json = await res.json();
        const data = json?.data !== undefined ? json.data : json;
        results = data?.results || [];
      }
    } catch {
      // network error
    }
  }

  return (
    <div className="py-16 sm:py-24 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      {/* Search Header */}
      <div className="space-y-6 text-center">
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--color-text,#0f172a)] tracking-tight">
          Search CITC Sapphire
        </h1>
        <form method="GET" action="/search" className="max-w-xl mx-auto relative">
          <SearchIcon className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search solutions, case studies, insights..."
            className="w-full pl-12 pr-28 py-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="absolute right-2 top-2 px-4 py-1.5 rounded-lg bg-[var(--color-primary,#2563eb)] text-white text-xs font-semibold hover:opacity-95 transition-opacity"
          >
            Search
          </button>
        </form>
      </div>

      {/* Results */}
      {query ? (
        <div className="space-y-4">
          <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
            {results.length} results found for &ldquo;{query}&rdquo;
          </p>

          {results.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-sm rounded-xl border border-dashed border-slate-200">
              No content matched your query. Try searching for &ldquo;cloud&rdquo;, &ldquo;devops&rdquo;, or &ldquo;microservices&rdquo;.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              {results.map((item) => (
                <Link
                  key={`${item.type}_${item.id}`}
                  href={item.url}
                  className="p-6 block hover:bg-slate-50/70 transition-colors group space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-800">
                      {item.type}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    {item.title}
                  </h2>
                  <p className="text-xs text-slate-500 line-clamp-2">{item.excerpt}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

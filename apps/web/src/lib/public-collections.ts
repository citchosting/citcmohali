// apps/web/src/lib/public-collections.ts
const API_URL = process.env.API_INTERNAL_URL || 'http://localhost:4000';

export async function fetchPublic<T>(path: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(`${API_URL}${path}`, { next: { revalidate: 300 } });
    if (!res.ok) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}


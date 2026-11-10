// packages/renderer/src/utils.ts
import type { TipTapNode, TocItem } from './types.js';

/**
 * Creates clean, URL-safe slug for heading anchors
 */
export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

/**
 * Recursively extracts plain text from a TipTap document node tree
 */
export function extractPlainText(node: TipTapNode | null | undefined): string {
  if (!node) return '';

  if (node.text) {
    return node.text;
  }

  if (node.content && Array.isArray(node.content)) {
    return node.content
      .map(extractPlainText)
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  return '';
}

/**
 * Extracts Table of Contents items (H2 - H4) with clean anchor IDs
 */
export function extractTOC(node: TipTapNode | null | undefined): TocItem[] {
  if (!node) return [];

  const items: TocItem[] = [];
  const seenIds = new Set<string>();

  function traverse(n: TipTapNode) {
    if (n.type === 'heading') {
      const level = Number(n.attrs?.level || 2);
      if (level >= 2 && level <= 4) {
        const text = extractPlainText(n);
        if (text) {
          const baseId = slugify(text) || `heading-${items.length + 1}`;
          let id = baseId;
          let counter = 1;
          while (seenIds.has(id)) {
            id = `${baseId}-${counter++}`;
          }
          seenIds.add(id);

          items.push({ id, text, level });
        }
      }
    }

    if (n.content && Array.isArray(n.content)) {
      for (const child of n.content) {
        traverse(child);
      }
    }
  }

  traverse(node);
  return items;
}

/**
 * Calculates estimated reading time in minutes (standard 200 words per minute)
 */
export function calculateReadingTime(node: TipTapNode | null | undefined): number {
  const text = extractPlainText(node);
  if (!text) return 1;

  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.ceil(words / 200);
  return Math.max(1, minutes);
}

/**
 * Extracts all media references from a TipTap document for tracking media usage
 */
export function extractMediaUsage(node: TipTapNode | null | undefined): string[] {
  if (!node) return [];

  const mediaIds = new Set<string>();

  function traverse(n: TipTapNode) {
    if (n.attrs?.mediaId) {
      mediaIds.add(String(n.attrs.mediaId));
    }

    if (n.type === 'gallery' && Array.isArray(n.attrs?.images)) {
      for (const img of n.attrs.images) {
        if (img.mediaId) mediaIds.add(String(img.mediaId));
      }
    }

    if (n.content && Array.isArray(n.content)) {
      for (const child of n.content) {
        traverse(child);
      }
    }
  }

  traverse(node);
  return Array.from(mediaIds);
}

/**
 * Sanitizes raw HTML strings for safe rendering in HTML embed blocks
 */
export function sanitizeHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  // Basic security stripping for server and browser contexts
  return rawHtml
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\bon\w+\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
}

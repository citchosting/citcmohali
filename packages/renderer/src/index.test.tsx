import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { CitcRenderer } from './renderer.js';
import {
  extractPlainText,
  extractTOC,
  calculateReadingTime,
  extractMediaUsage,
  sanitizeHtml,
  slugify,
} from './utils.js';
import type { TipTapNode } from './types.js';

describe('CitcRenderer Test Suite', () => {
  const sampleDoc: TipTapNode = {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: 'Cloud Architecture & Microservices' }],
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'This is ' },
          { type: 'text', text: 'bold text', marks: [{ type: 'bold' }] },
          { type: 'text', text: ' and ' },
          {
            type: 'text',
            text: 'a secure link',
            marks: [{ type: 'link', attrs: { href: 'https://citc.in' } }],
          },
          { type: 'text', text: '.' },
        ],
      },
      {
        type: 'heading',
        attrs: { level: 3 },
        content: [{ type: 'text', text: 'DevOps & CI/CD Pipelines' }],
      },
      {
        type: 'callout',
        attrs: { type: 'tip' },
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'Automate unit tests before staging deployment.' }],
          },
        ],
      },
      {
        type: 'tldr',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'Key takeaway: zero-downtime releases require Blue-Green setup.' }],
          },
        ],
      },
      {
        type: 'image',
        attrs: {
          src: '/uploads/citc-main/image.webp',
          alt: 'Cloud Architecture Diagram',
          caption: 'High-availability Kubernetes Cluster',
          mediaId: 'med_cloud_123',
        },
      },
    ],
  };

  it('renders TipTap document to HTML string correctly', () => {
    const html = renderToString(<CitcRenderer doc={sampleDoc} />);
    expect(html).toContain('Cloud Architecture &amp; Microservices');
    expect(html).toContain('<strong class="font-bold text-[var(--color-text,#0f172a)]">bold text</strong>');
    expect(html).toContain('href="https://citc.in"');
    expect(html).toContain('DevOps &amp; CI/CD Pipelines');
    expect(html).toContain('Key Takeaways / TL;DR');
    expect(html).toContain('alt="Cloud Architecture Diagram"');
    expect(html).toContain('High-availability Kubernetes Cluster');
  });

  it('extracts clean plain text from document', () => {
    const text = extractPlainText(sampleDoc);
    expect(text).toContain('Cloud Architecture & Microservices');
    expect(text).toContain('This is bold text and a secure link .');
    expect(text).toContain('DevOps & CI/CD Pipelines');
    expect(text).toContain('Automate unit tests before staging deployment.');
  });

  it('extracts Table of Contents with unique slug anchors', () => {
    const toc = extractTOC(sampleDoc);
    expect(toc).toHaveLength(2);
    expect(toc[0]).toEqual({
      id: 'cloud-architecture-microservices',
      text: 'Cloud Architecture & Microservices',
      level: 2,
    });
    expect(toc[1]).toEqual({
      id: 'devops-cicd-pipelines',
      text: 'DevOps & CI/CD Pipelines',
      level: 3,
    });
  });

  it('calculates reading time (at least 1 minute for small docs)', () => {
    const time = calculateReadingTime(sampleDoc);
    expect(time).toBe(1);
  });

  it('extracts media usage IDs for database integrity checks', () => {
    const media = extractMediaUsage(sampleDoc);
    expect(media).toEqual(['med_cloud_123']);
  });

  it('sanitizes malicious HTML embeddings', () => {
    const malicious = '<p>Normal</p><script>alert("hack")</script><img src="x" onerror="alert(1)">';
    const clean = sanitizeHtml(malicious);
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('alert');
    expect(clean).toContain('<p>Normal</p>');
  });

  it('slugify handles symbols, spaces and multiple dashes cleanly', () => {
    expect(slugify('Cloud Architecture & Engineering — 2026!')).toBe('cloud-architecture-engineering-2026');
  });
});


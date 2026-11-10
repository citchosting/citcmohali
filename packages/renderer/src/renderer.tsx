'use client';
// packages/renderer/src/renderer.tsx
import React from 'react';
import type { TipTapNode } from './types.js';
import { RenderNode } from './components/nodes.js';

export interface CitcRendererProps {
  doc: TipTapNode | null | undefined;
  className?: string;
}

export function CitcRenderer({ doc, className = 'citc-prose' }: CitcRendererProps) {
  if (!doc) return null;

  return (
    <article className={className}>
      <RenderNode node={doc} />
    </article>
  );
}

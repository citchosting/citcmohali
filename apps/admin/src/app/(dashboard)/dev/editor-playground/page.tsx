'use client';
// apps/admin/src/app/(dashboard)/dev/editor-playground/page.tsx

import React, { useState } from 'react';
import { CitcEditor } from '@/components/editor/citc-editor';
import { CitcRenderer, type TipTapNode } from '@citc/renderer';

const INITIAL_DOC = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: 'CITC Editor v3 Playground' }],
    },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Welcome to ' },
        { type: 'variableChip', attrs: { name: 'centre.fullName' } },
        { type: 'text', text: '. Type "/" on a new line to insert any block.' },
      ],
    },
    {
      type: 'callout',
      attrs: { variant: 'info' },
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Callout block rendered live!' }] }],
    },
    {
      type: 'tldr',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Quick 40-word summary for GEO.' }] }],
    },
  ],
};

export default function EditorPlaygroundPage() {
  const [doc, setDoc] = useState<unknown>(INITIAL_DOC);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Editor v3 Playground</h1>
        <p className="text-sm text-slate-500">Test every block type, slash menu, variable chip, and public renderer parity.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700">Editor (Full Profile)</h2>
          <CitcEditor docId="playground-1" value={doc} onChange={setDoc} profile="full" />
          <div className="bg-slate-900 text-slate-100 rounded-xl p-4 text-xs font-mono max-h-72 overflow-auto">
            <pre>{JSON.stringify(doc, null, 2)}</pre>
          </div>
        </div>
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700">Public Renderer Output</h2>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <CitcRenderer doc={doc as TipTapNode} />
          </div>
        </div>
      </div>
    </div>
  );
}


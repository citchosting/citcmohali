'use client';
// apps/web/src/app/__builder/page.tsx

import React, { Component, useEffect, useState } from 'react';
import type { SectionInstance } from '@citc/shared';
import { SectionRenderer } from '@citc/sections';

class SectionErrorBoundary extends Component<
  { sectionId: string; children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { sectionId: string; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 my-2 border-2 border-dashed border-red-300 bg-red-50 text-red-800 text-sm rounded-lg">
          Section ({this.props.sectionId}) failed to render: {this.state.message}
        </div>
      );
    }
    return this.props.children;
  }
}

export default function BuilderPreviewCanvasPage() {
  const [sections, setSections] = useState<SectionInstance[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    window.parent?.postMessage({ type: 'builder:ready' }, '*');

    const onMessage = (event: MessageEvent) => {
      const data = event.data as {
        type?: string;
        sections?: SectionInstance[];
        selectedId?: string | null;
      };
      if (!data || typeof data !== 'object') return;
      if (data.type === 'builder:load' || data.type === 'builder:patch') {
        if (Array.isArray(data.sections)) {
          setSections(data.sections);
        }
      }
      if (data.type === 'builder:select') {
        setSelectedId(data.selectedId ?? null);
      }
    };

    window.addEventListener('message', onMessage);
    const ro = new ResizeObserver(() => {
      window.parent?.postMessage(
        { type: 'preview:height', height: document.documentElement.scrollHeight },
        '*',
      );
    });
    ro.observe(document.body);

    return () => {
      window.removeEventListener('message', onMessage);
      ro.disconnect();
    };
  }, []);

  if (sections.length === 0) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-400 text-sm p-8 text-center">
        Add a section from the left panel to start building this page.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg,#ffffff)]">
      {sections.map((sec) => {
        const isSelected = sec.id === selectedId;
        const isHovered = sec.id === hoveredId;
        return (
          <div
            key={sec.id}
            data-section-id={sec.id}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedId(sec.id);
              window.parent?.postMessage({ type: 'preview:click', sectionId: sec.id }, '*');
            }}
            onMouseEnter={() => {
              setHoveredId(sec.id);
              window.parent?.postMessage({ type: 'preview:hover', sectionId: sec.id }, '*');
            }}
            onMouseLeave={() => {
              setHoveredId(null);
            }}
            className={`relative cursor-pointer transition-all ${
              !sec.enabled ? 'opacity-40 grayscale' : ''
            } ${
              isSelected
                ? 'ring-2 ring-blue-600 ring-inset'
                : isHovered
                  ? 'ring-1 ring-blue-400/70 ring-inset'
                  : ''
            }`}
          >
            {isSelected && (
              <div className="absolute top-2 left-2 z-30 px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-semibold uppercase tracking-wide shadow">
                {sec.type}
              </div>
            )}
            <SectionErrorBoundary sectionId={sec.id}>
              <SectionRenderer section={{ ...sec, enabled: true }} />
            </SectionErrorBoundary>
          </div>
        );
      })}
    </div>
  );
}


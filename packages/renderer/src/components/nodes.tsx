'use client';
// packages/renderer/src/components/nodes.tsx
import React from 'react';
import type { TipTapNode } from '../types.js';
import { RenderMarks } from './marks.js';
import { slugify, extractPlainText, sanitizeHtml } from '../utils.js';
import {
  Info,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Lightbulb,
  ChevronDown,
} from 'lucide-react';

interface RenderNodeProps {
  node: TipTapNode;
  index?: number;
}

export function RenderNode({ node, index = 0 }: RenderNodeProps): React.ReactNode {
  if (!node) return null;

  // 1. Text node with marks
  if (node.type === 'text') {
    return <RenderMarks marks={node.marks}>{node.text}</RenderMarks>;
  }

  const children = node.content?.map((child, i) => (
    <RenderNode key={i} node={child} index={i} />
  ));

  switch (node.type) {
    case 'doc':
      return <>{children}</>;

    case 'paragraph':
      // Empty paragraph check: if empty, render non-collapsing space or small spacing
      if (!node.content || node.content.length === 0) {
        return <p className="mb-4">&nbsp;</p>;
      }
      return (
        <p className="mb-5 leading-relaxed text-[var(--color-text,#334155)] font-normal text-base">
          {children}
        </p>
      );

    case 'heading': {
      const level = Number(node.attrs?.level || 2);
      const text = extractPlainText(node);
      const anchorId = slugify(text);

      if (level === 2) {
        return (
          <h2
            id={anchorId}
            className="text-2xl sm:text-3xl font-extrabold text-[var(--color-text,#0f172a)] tracking-tight mt-10 mb-4 scroll-mt-24 group"
          >
            {children}
            <a
              href={`#${anchorId}`}
              className="ml-2 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity hover:text-[var(--color-primary,#2563eb)]"
              aria-label="Link to section"
            >
              #
            </a>
          </h2>
        );
      }
      if (level === 3) {
        return (
          <h3
            id={anchorId}
            className="text-xl sm:text-2xl font-bold text-[var(--color-text,#0f172a)] tracking-tight mt-8 mb-3 scroll-mt-24 group"
          >
            {children}
            <a
              href={`#${anchorId}`}
              className="ml-2 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity hover:text-[var(--color-primary,#2563eb)]"
              aria-label="Link to subsection"
            >
              #
            </a>
          </h3>
        );
      }
      return (
        <h4
          id={anchorId}
          className="text-lg font-bold text-[var(--color-text,#0f172a)] mt-6 mb-2 scroll-mt-24 group"
        >
          {children}
        </h4>
      );
    }

    case 'bulletList':
      return <ul className="list-disc pl-6 mb-5 space-y-2 text-[var(--color-text,#334155)]">{children}</ul>;

    case 'orderedList':
      return <ol className="list-decimal pl-6 mb-5 space-y-2 text-[var(--color-text,#334155)]">{children}</ol>;

    case 'listItem':
      return <li className="leading-relaxed">{children}</li>;

    case 'taskList':
      return <ul className="space-y-2 mb-5 list-none pl-0">{children}</ul>;

    case 'taskItem': {
      const checked = Boolean(node.attrs?.checked);
      return (
        <li className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={checked}
            readOnly
            className="mt-1 rounded border-slate-300 text-[var(--color-primary,#2563eb)] pointer-events-none"
          />
          <div className={checked ? 'line-through text-slate-400' : ''}>{children}</div>
        </li>
      );
    }

    case 'blockquote': {
      const citation = node.attrs?.citation;
      return (
        <blockquote className="my-6 pl-5 border-l-4 border-[var(--color-primary,#2563eb)] italic text-slate-700 bg-[var(--color-primary-subtle,#f8fafc)]/50 py-3 rounded-r-lg">
          <div className="mb-1">{children}</div>
          {citation && <cite className="block text-xs font-semibold not-italic text-slate-500">— {citation}</cite>}
        </blockquote>
      );
    }

    case 'codeBlock': {
      const language = node.attrs?.language || 'typescript';
      return (
        <div className="my-6 rounded-xl overflow-hidden border border-slate-800 bg-slate-900 text-slate-100 shadow-md">
          {language && (
            <div className="px-4 py-2 bg-slate-950 text-slate-400 text-xs font-mono font-semibold flex items-center justify-between border-b border-slate-800">
              <span>{language}</span>
            </div>
          )}
          <pre className="p-4 overflow-x-auto font-mono text-xs sm:text-sm leading-relaxed text-slate-200">
            <code>{children}</code>
          </pre>
        </div>
      );
    }

    case 'horizontalRule':
      return <hr className="my-10 border-t border-[var(--color-border,#e2e8f0)]" />;

    case 'table':
      return (
        <div className="my-6 overflow-x-auto rounded-lg border border-[var(--color-border,#e2e8f0)]">
          <table className="w-full text-left text-sm border-collapse">{children}</table>
        </div>
      );

    case 'tableRow':
      return <tr className="border-b border-[var(--color-border,#e2e8f0)] hover:bg-slate-50/50">{children}</tr>;

    case 'tableHeader':
      return (
        <th className="p-3.5 bg-slate-100 text-[var(--color-text,#0f172a)] font-bold text-xs uppercase tracking-wider">
          {children}
        </th>
      );

    case 'tableCell':
      return <td className="p-3.5 text-slate-700 align-top">{children}</td>;

    case 'image': {
      const { src, alt, caption, size, align, link } = node.attrs || {};
      let sizeClass = 'max-w-2xl mx-auto';
      if (size === 'small') sizeClass = 'max-w-md';
      else if (size === 'wide') sizeClass = 'max-w-5xl mx-auto';
      else if (size === 'full') sizeClass = 'w-full';

      let alignClass = 'mx-auto';
      if (align === 'left') alignClass = 'mr-auto';
      else if (align === 'right') alignClass = 'ml-auto';

      const imgElement = (
        <figure className={`my-8 ${sizeClass} ${alignClass}`}>
          <div className="overflow-hidden rounded-[var(--radius-card,12px)] border border-[var(--color-border,#e2e8f0)] shadow-sm bg-slate-100">
            <img src={src} alt={alt || 'Image'} className="w-full h-auto object-cover" />
          </div>
          {caption && (
            <figcaption className="mt-2 text-center text-xs text-slate-500 italic">
              {caption}
            </figcaption>
          )}
        </figure>
      );

      if (link) {
        return (
          <a href={link} target="_blank" rel="noopener noreferrer" className="block">
            {imgElement}
          </a>
        );
      }
      return imgElement;
    }

    case 'gallery': {
      const images = node.attrs?.images || [];
      const cols = Number(node.attrs?.columns || 3);
      return (
        <div
          className={`my-8 grid gap-4 ${
            cols === 2
              ? 'grid-cols-1 sm:grid-cols-2'
              : cols === 4
              ? 'grid-cols-2 md:grid-cols-4'
              : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'
          }`}
        >
          {images.map((img: { src: string; alt?: string; caption?: string }, i: number) => (
            <div
              key={i}
              className="rounded-lg overflow-hidden border border-slate-200 aspect-4/3 bg-slate-100 relative group"
            >
              <img src={img.src} alt={img.alt || `Gallery item ${i}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              {img.caption && (
                <div className="absolute inset-x-0 bottom-0 p-2 bg-black/70 text-white text-[11px]">
                  {img.caption}
                </div>
              )}
            </div>
          ))}
        </div>
      );
    }

    case 'videoEmbed': {
      const src = node.attrs?.src;
      return (
        <div className="my-8 aspect-16/9 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 shadow-md">
          {src?.includes('youtube') || src?.includes('vimeo') ? (
            <iframe
              src={src}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <video src={src} controls className="w-full h-full object-cover" />
          )}
        </div>
      );
    }

    case 'buttonGroup':
      return <div className="my-6 flex flex-wrap items-center gap-3">{children}</div>;

    case 'button': {
      const { label, url, href, variant } = (node.attrs || {}) as Record<string, string | undefined>;
      const targetHref = href || url || '#';
      const isAction = targetHref === 'action:open-counselling';
      const isPrimary = variant !== 'secondary';
      const cls = `inline-flex items-center justify-center px-6 py-2.5 rounded-[var(--radius-button,8px)] text-xs sm:text-sm font-semibold transition-all ${
        isPrimary
          ? 'bg-[var(--color-primary,#2563eb)] text-white shadow-sm hover:opacity-95'
          : 'bg-white border border-slate-300 text-slate-800 hover:bg-slate-50'
      }`;
      if (isAction) {
        return (
          <button
            type="button"
            onClick={() => (window as unknown as { __openCounselling?: (o: { source: string }) => void }).__openCounselling?.({ source: 'editor-cta' })}
            className={cls}
          >
            {label || children}
          </button>
        );
      }
      return (
        <a href={targetHref} className={cls}>
          {label || children}
        </a>
      );
    }

    case 'columns': {
      const cols = Number(node.attrs?.cols || node.attrs?.count || 2);
      return (
        <div
          className={`my-8 grid gap-8 ${
            cols === 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2'
          }`}
        >
          {children}
        </div>
      );
    }

    case 'column':
      return <div className="space-y-4">{children}</div>;

    case 'callout': {
      const type = (node.attrs?.variant || node.attrs?.type || 'info') as string;
      const typeMap = {
        info: {
          bg: 'bg-blue-50 border-blue-200 text-blue-900',
          icon: <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />,
        },
        success: {
          bg: 'bg-emerald-50 border-emerald-200 text-emerald-900',
          icon: <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />,
        },
        warning: {
          bg: 'bg-amber-50 border-amber-200 text-amber-900',
          icon: <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />,
        },
        danger: {
          bg: 'bg-rose-50 border-rose-200 text-rose-900',
          icon: <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />,
        },
        tip: {
          bg: 'bg-cyan-50 border-cyan-200 text-cyan-900',
          icon: <Lightbulb className="w-5 h-5 text-cyan-600 shrink-0 mt-0.5" />,
        },
      };

      const current = typeMap[type as keyof typeof typeMap] || typeMap.info;
      return (
        <div className={`my-6 p-4 rounded-xl border flex items-start gap-3 text-sm leading-relaxed ${current.bg}`}>
          {current.icon}
          <div className="flex-1 space-y-1">{children}</div>
        </div>
      );
    }

    case 'accordion':
      return <div className="my-6 space-y-3">{children}</div>;

    case 'accordionItem': {
      const title = node.attrs?.title || 'Click to expand';
      return (
        <details className="group rounded-xl border border-[var(--color-border,#e2e8f0)] bg-[var(--color-surface,#f8fafc)] p-4 open:bg-white transition-colors">
          <summary className="font-bold text-sm text-[var(--color-text,#0f172a)] cursor-pointer list-none flex items-center justify-between">
            <span>{title}</span>
            <ChevronDown className="w-4 h-4 text-slate-400 group-open:rotate-180 transition-transform" />
          </summary>
          <div className="pt-3 text-sm leading-relaxed text-slate-700">{children}</div>
        </details>
      );
    }

    case 'tldr':
      return (
        <div className="my-8 p-6 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50/50 border border-blue-200 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-blue-800 font-extrabold text-xs uppercase tracking-wider">
            <Lightbulb className="w-4 h-4 text-blue-600" />
            <span>Key Takeaways / TL;DR</span>
          </div>
          <div className="text-sm font-medium text-slate-800 leading-relaxed">{children}</div>
        </div>
      );

    case 'ctaBox': {
      const { title, text, description, buttonLabel, buttonUrl, buttonHref } = (node.attrs || {}) as Record<string, string | undefined>;
      const desc = description || text;
      const targetHref = buttonHref || buttonUrl || '/contact';
      const isAction = targetHref === 'action:open-counselling';
      return (
        <div className="my-10 p-8 rounded-2xl bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white text-center space-y-4 shadow-xl">
          <h3 className="text-xl sm:text-2xl font-black">{title || 'Ready to transform your career?'}</h3>
          {desc && <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">{desc}</p>}
          <div className="pt-2">
            {isAction ? (
              <button
                type="button"
                onClick={() => (window as unknown as { __openCounselling?: (o: { source: string }) => void }).__openCounselling?.({ source: 'editor-cta' })}
                className="inline-block px-7 py-3 rounded-[var(--radius-button,8px)] font-bold text-xs bg-white text-slate-900 hover:bg-slate-100 shadow-md transition-all"
              >
                {buttonLabel || 'Book Free Counselling'}
              </button>
            ) : (
              <a
                href={targetHref}
                className="inline-block px-7 py-3 rounded-[var(--radius-button,8px)] font-bold text-xs bg-white text-slate-900 hover:bg-slate-100 shadow-md transition-all"
              >
                {buttonLabel || 'Contact Us'}
              </a>
            )}
          </div>
        </div>
      );
    }

    case 'tabs':
      return <div className="my-6 space-y-4">{children}</div>;

    case 'tabItem': {
      const label = String(node.attrs?.label || 'Tab');
      return (
        <div className="rounded-xl border border-slate-200 p-4 bg-white">
          <div className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-2">{label}</div>
          <div>{children}</div>
        </div>
      );
    }

    case 'toc':
      return (
        <nav aria-label="Table of contents" className="my-6 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700">
          <div className="font-bold text-xs uppercase tracking-wider text-slate-500 mb-1">On this page</div>
          <p className="text-xs text-slate-500">Scroll down to explore all sections.</p>
        </nav>
      );

    case 'statsRow': {
      const items = Array.isArray(node.attrs?.items)
        ? (node.attrs.items as Array<{ value: string; label: string }>)
        : [];
      return (
        <div className="my-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
          {items.map((st, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <div className="text-xl font-black text-blue-600">{st.value}</div>
              <div className="text-xs text-slate-600 mt-1">{st.label}</div>
            </div>
          ))}
        </div>
      );
    }

    case 'iconList': {
      const items = Array.isArray(node.attrs?.items) ? (node.attrs.items as string[]) : [];
      return (
        <ul className="my-6 space-y-2 list-none pl-0">
          {items.map((txt, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{txt}</span>
            </li>
          ))}
        </ul>
      );
    }

    case 'variableChip':
      return <span>{`{{${String(node.attrs?.name || 'centre.name')}}}`}</span>;

    case 'htmlEmbed': {
      const html = sanitizeHtml(node.attrs?.html || '');
      return <div className="my-6" dangerouslySetInnerHTML={{ __html: html }} />;
    }

    default:
      // Unknown nodes pass their children through safely
      return <div key={index}>{children}</div>;
  }
}

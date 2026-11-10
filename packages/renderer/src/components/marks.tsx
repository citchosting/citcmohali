// packages/renderer/src/components/marks.tsx
import React from 'react';
import type { TipTapMark } from '../types.js';

interface RenderMarksProps {
  marks?: TipTapMark[];
  children: React.ReactNode;
}

export function RenderMarks({ marks, children }: RenderMarksProps) {
  if (!marks || marks.length === 0) {
    return <>{children}</>;
  }

  let element = <>{children}</>;

  for (const mark of marks) {
    switch (mark.type) {
      case 'bold':
        element = <strong className="font-bold text-[var(--color-text,#0f172a)]">{element}</strong>;
        break;

      case 'italic':
        element = <em className="italic">{element}</em>;
        break;

      case 'underline':
        element = <span className="underline underline-offset-4">{element}</span>;
        break;

      case 'strike':
        element = <s className="line-through text-slate-400">{element}</s>;
        break;

      case 'code':
        element = (
          <code className="px-1.5 py-0.5 rounded bg-slate-100 text-pink-600 dark:bg-slate-800 dark:text-pink-400 font-mono text-xs">
            {element}
          </code>
        );
        break;

      case 'link': {
        const href = mark.attrs?.href || '#';
        const target = mark.attrs?.target || (href.startsWith('http') ? '_blank' : undefined);
        const rel = target === '_blank' ? 'noopener noreferrer' : mark.attrs?.rel;
        element = (
          <a
            href={href}
            target={target}
            rel={rel}
            className="text-[var(--color-primary,#2563eb)] underline underline-offset-4 hover:opacity-80 transition-opacity font-medium"
          >
            {element}
          </a>
        );
        break;
      }

      case 'highlight':
        element = (
          <mark className="bg-amber-200/60 dark:bg-amber-500/20 px-1 py-0.5 rounded text-inherit">
            {element}
          </mark>
        );
        break;

      case 'textStyle': {
        const color = mark.attrs?.color;
        let colorClass = '';
        if (color === 'primary') colorClass = 'text-[var(--color-primary,#2563eb)]';
        else if (color === 'secondary') colorClass = 'text-[var(--color-secondary,#4f46e5)]';
        else if (color === 'accent') colorClass = 'text-[var(--color-accent,#06b6d4)]';
        else if (color === 'muted') colorClass = 'text-[var(--color-text-muted,#64748b)]';

        if (colorClass) {
          element = <span className={colorClass}>{element}</span>;
        }
        break;
      }

      case 'subscript':
        element = <sub className="text-[0.75em] align-sub">{element}</sub>;
        break;

      case 'superscript':
        element = <sup className="text-[0.75em] align-super">{element}</sup>;
        break;

      default:
        // Pass through unknown marks safely
        break;
    }
  }

  return element;
}


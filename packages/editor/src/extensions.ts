// packages/editor/src/extensions.ts
import { Node, mergeAttributes } from '@tiptap/core';

export const CalloutNode = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes() {
    return {
      variant: { default: 'info' },
      title: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="callout"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'callout',
        class: 'border-l-4 border-blue-500 bg-blue-50/70 p-4 rounded-r-lg my-3',
      }),
      0,
    ];
  },
});

export const AccordionItemNode = Node.create({
  name: 'accordionItem',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes() {
    return {
      title: { default: 'Accordion Item' },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="accordion-item"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'accordion-item',
        class: 'border border-slate-200 rounded-lg p-3 my-2 bg-slate-50/50',
      }),
      0,
    ];
  },
});

export const AccordionNode = Node.create({
  name: 'accordion',
  group: 'block',
  content: 'accordionItem+',
  parseHTML() {
    return [{ tag: 'div[data-type="accordion"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'accordion', class: 'my-4 space-y-2' }), 0];
  },
});

export const ColumnNode = Node.create({
  name: 'column',
  content: 'block+',
  isolating: true,
  parseHTML() {
    return [{ tag: 'div[data-type="column"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'column',
        class: 'border border-dashed border-slate-300 rounded-lg p-3 min-h-[48px]',
      }),
      0,
    ];
  },
});

export const ColumnsNode = Node.create({
  name: 'columns',
  group: 'block',
  content: 'column{2,3}',
  addAttributes() {
    return {
      cols: { default: 2 },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="columns"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    const cols = Number(HTMLAttributes.cols || 2);
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'columns',
        class: `grid gap-4 my-4 ${cols === 3 ? 'grid-cols-3' : 'grid-cols-2'}`,
      }),
      0,
    ];
  },
});

export const ButtonNode = Node.create({
  name: 'button',
  group: 'block',
  atom: true,
  addAttributes() {
    return {
      label: { default: 'Book Free Counselling' },
      href: { default: 'action:open-counselling' },
      variant: { default: 'primary' },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="cta-button"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'cta-button',
        class: 'inline-block px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold my-2',
      }),
      HTMLAttributes.label || 'Button',
    ];
  },
});

export const CtaBoxNode = Node.create({
  name: 'ctaBox',
  group: 'block',
  atom: true,
  addAttributes() {
    return {
      title: { default: 'Talk to a Career Counsellor' },
      description: { default: 'Get course syllabus, fee structure, and upcoming batch dates.' },
      buttonLabel: { default: 'Book Free Counselling' },
      buttonHref: { default: 'action:open-counselling' },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="cta-box"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'cta-box',
        class: 'p-4 rounded-xl bg-blue-50 border border-blue-200 my-4',
      }),
      `CTA: ${HTMLAttributes.title}`,
    ];
  },
});

export const TldrNode = Node.create({
  name: 'tldr',
  group: 'block',
  content: 'block+',
  defining: true,
  parseHTML() {
    return [{ tag: 'div[data-type="tldr"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'tldr',
        class: 'p-4 rounded-xl bg-slate-100 border border-slate-200 my-4',
      }),
      0,
    ];
  },
});

export const TabItemNode = Node.create({
  name: 'tabItem',
  content: 'block+',
  defining: true,
  addAttributes() {
    return {
      label: { default: 'Tab' },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="tab-item"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'tab-item',
        class: 'border border-slate-200 rounded-lg p-3 my-1',
      }),
      0,
    ];
  },
});

export const TabsNode = Node.create({
  name: 'tabs',
  group: 'block',
  content: 'tabItem+',
  parseHTML() {
    return [{ tag: 'div[data-type="tabs"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'tabs', class: 'my-4 space-y-2' }), 0];
  },
});

export const TocNode = Node.create({
  name: 'toc',
  group: 'block',
  atom: true,
  parseHTML() {
    return [{ tag: 'div[data-type="toc"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'toc',
        class: 'p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 my-3',
      }),
      'Table of Contents (auto-generated from headings)',
    ];
  },
});

export const StatsRowNode = Node.create({
  name: 'statsRow',
  group: 'block',
  atom: true,
  addAttributes() {
    return {
      items: {
        default: [
          { value: '100%', label: 'Practical Training' },
          { value: '10+', label: 'Live Projects' },
        ],
      },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="stats-row"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'stats-row',
        class: 'p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 my-3',
      }),
      'Stats Row Block',
    ];
  },
});

export const IconListNode = Node.create({
  name: 'iconList',
  group: 'block',
  atom: true,
  addAttributes() {
    return {
      items: {
        default: ['Industry-aligned curriculum', 'Hands-on lab sessions', 'Placement assistance'],
      },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="icon-list"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'icon-list',
        class: 'p-3 rounded-lg bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-900 my-3',
      }),
      'Icon Checklist Block',
    ];
  },
});

export const HtmlEmbedNode = Node.create({
  name: 'htmlEmbed',
  group: 'block',
  atom: true,
  addAttributes() {
    return {
      html: { default: '' },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="html-embed"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'html-embed',
        class: 'p-3 rounded-lg bg-slate-900 text-slate-100 font-mono text-xs my-3',
      }),
      `HTML Embed (${String(HTMLAttributes.html || '').slice(0, 40)}...)`,
    ];
  },
});

export const VariableChipNode = Node.create({
  name: 'variableChip',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes() {
    return {
      name: { default: 'centre.name' },
    };
  },
  parseHTML() {
    return [{ tag: 'span[data-type="variable-chip"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'variable-chip',
        class: 'inline-flex items-center px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 font-mono text-xs mx-0.5',
      }),
      `{{${HTMLAttributes.name}}}`,
    ];
  },
});


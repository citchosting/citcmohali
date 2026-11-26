'use client';
// packages/editor/src/citc-editor.tsx

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import { TextStyle } from '@tiptap/extension-text-style';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableHeader from '@tiptap/extension-table-header';
import TableCell from '@tiptap/extension-table-cell';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Image from '@tiptap/extension-image';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Code,
  Link2,
  Heading2,
  Heading3,
  Heading4,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Table as TableIcon,
  ImageIcon,
  Sparkles,
  Clock,
  FileText,
  AlertTriangle,
  Braces,
  Minus,
  Columns2,
  ChevronDownSquare,
  Info,
  MousePointerClick,
  ListTree,
  BarChart3,
  CheckCircle2,
  Code2,
} from 'lucide-react';
import { cleanPastedHtml } from './paste-cleanup.js';
import {
  CalloutNode,
  AccordionNode,
  AccordionItemNode,
  ColumnsNode,
  ColumnNode,
  ButtonNode,
  CtaBoxNode,
  TldrNode,
  TabsNode,
  TabItemNode,
  TocNode,
  StatsRowNode,
  IconListNode,
  HtmlEmbedNode,
  VariableChipNode,
} from './extensions.js';

export type EditorProfile = 'full' | 'compact' | 'basic' | 'inline' | 'minimal';

export const CENTRE_VARIABLES = [
  { key: 'centre.name', label: 'Centre Name' },
  { key: 'centre.fullName', label: 'Full Centre Name' },
  { key: 'centre.city', label: 'City' },
  { key: 'centre.area', label: 'Area / Locality' },
  { key: 'centre.phone', label: 'Primary Phone' },
  { key: 'centre.whatsapp', label: 'WhatsApp Number' },
  { key: 'centre.hours', label: "Today's Hours" },
  { key: 'centre.nextBatchDate', label: 'Next Batch Date' },
  { key: 'centre.feesFrom', label: 'Fees Starting From' },
  { key: 'centre.trainerCount', label: 'Trainer Count' },
  { key: 'centre.googleRating', label: 'Google Rating' },
  { key: 'centre.coursesCount', label: 'Courses Count' },
  { key: 'centre.placedStudentsCount', label: 'Placed Students Count' },
] as const;

export interface CitcEditorProps {
  /** Stable document identifier. Only when docId changes does external value reset editor content. */
  docId?: string;
  value: unknown;
  onChange: (json: unknown) => void;
  profile?: EditorProfile;
  placeholder?: string;
  className?: string;
  readOnly?: boolean;
  onImageDrop?: (file: File) => Promise<string | null>;
  onOpenMediaPicker?: (onSelect: (media: { id: string; url: string; alt?: string }) => void) => void;
}

interface SlashCommandItem {
  id: string;
  label: string;
  description: string;
  keywords: string[];
  icon: React.ComponentType<{ className?: string }>;
  action: (editor: NonNullable<ReturnType<typeof useEditor>>) => void;
}

export function CitcEditor({
  docId,
  value,
  onChange,
  profile = 'full',
  placeholder = 'Write content or press "/" for blocks...',
  className = '',
  readOnly = false,
  onImageDrop,
  onOpenMediaPicker,
}: CitcEditorProps) {
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashQuery, setSlashQuery] = useState('');
  const [slashIndex, setSlashIndex] = useState(0);
  const [varsMenuOpen, setVarsMenuOpen] = useState(false);
  const [h4Warning, setH4Warning] = useState(false);
  const [stats, setStats] = useState({ words: 0, chars: 0, readingMin: 1 });
  const lastDocIdRef = useRef<string | undefined>(docId);

  const isMinimalLike = profile === 'minimal' || profile === 'inline';
  const isFullLike = profile === 'full' || profile === 'compact';

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        heading: !isMinimalLike ? { levels: [2, 3, 4] } : false,
        bulletList: isMinimalLike ? false : undefined,
        orderedList: isMinimalLike ? false : undefined,
        blockquote: isMinimalLike ? false : undefined,
        codeBlock: profile !== 'full' ? false : undefined,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { class: 'text-blue-600 underline underline-offset-4' },
      }),
      Underline,
      Highlight.configure({ multicolor: true }),
      TextStyle,
      VariableChipNode,
      ...(isFullLike
        ? [
            Table.configure({ resizable: true }),
            TableRow,
            TableHeader,
            TableCell,
            TaskList,
            TaskItem.configure({ nested: true }),
            Image.configure({ inline: false, allowBase64: true }),
            CalloutNode,
            AccordionNode,
            AccordionItemNode,
            ColumnsNode,
            ColumnNode,
            ButtonNode,
            CtaBoxNode,
            TldrNode,
            TabsNode,
            TabItemNode,
            TocNode,
            StatsRowNode,
            IconListNode,
            HtmlEmbedNode,
          ]
        : []),
    ],
    [profile, isMinimalLike, isFullLike, placeholder],
  );

  const slashCommands: SlashCommandItem[] = useMemo(
    () => [
      {
        id: 'h2',
        label: 'Heading 2',
        description: 'Section heading',
        keywords: ['h2', 'heading', 'title'],
        icon: Heading2,
        action: (ed) => ed.chain().focus().toggleHeading({ level: 2 }).run(),
      },
      {
        id: 'h3',
        label: 'Heading 3',
        description: 'Subsection heading',
        keywords: ['h3', 'subheading'],
        icon: Heading3,
        action: (ed) => ed.chain().focus().toggleHeading({ level: 3 }).run(),
      },
      {
        id: 'bullet',
        label: 'Bullet List',
        description: 'Unordered list',
        keywords: ['ul', 'list', 'bullet'],
        icon: List,
        action: (ed) => ed.chain().focus().toggleBulletList().run(),
      },
      {
        id: 'ordered',
        label: 'Numbered List',
        description: 'Ordered steps',
        keywords: ['ol', 'numbered', 'steps'],
        icon: ListOrdered,
        action: (ed) => ed.chain().focus().toggleOrderedList().run(),
      },
      {
        id: 'task',
        label: 'Checklist',
        description: 'Interactive task list',
        keywords: ['todo', 'check', 'task'],
        icon: CheckSquare,
        action: (ed) => ed.chain().focus().toggleTaskList().run(),
      },
      {
        id: 'callout',
        label: 'Callout',
        description: 'Highlighted info box',
        keywords: ['info', 'note', 'callout', 'tip'],
        icon: Info,
        action: (ed) =>
          ed
            .chain()
            .focus()
            .insertContent({
              type: 'callout',
              attrs: { variant: 'info' },
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Key takeaway or note...' }] }],
            })
            .run(),
      },
      {
        id: 'tldr',
        label: 'TL;DR Summary',
        description: 'Quick answer box for GEO',
        keywords: ['tldr', 'summary', 'answer'],
        icon: Sparkles,
        action: (ed) =>
          ed
            .chain()
            .focus()
            .insertContent({
              type: 'tldr',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Quick summary...' }] }],
            })
            .run(),
      },
      {
        id: 'accordion',
        label: 'Accordion',
        description: 'Collapsible FAQ / syllabus block',
        keywords: ['accordion', 'faq', 'collapse'],
        icon: ChevronDownSquare,
        action: (ed) =>
          ed
            .chain()
            .focus()
            .insertContent({
              type: 'accordion',
              content: [
                {
                  type: 'accordionItem',
                  attrs: { title: 'Module 1: Overview' },
                  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Details here...' }] }],
                },
              ],
            })
            .run(),
      },
      {
        id: 'tabs',
        label: 'Tabs',
        description: 'Tabbed content panel',
        keywords: ['tabs', 'tab'],
        icon: Columns2,
        action: (ed) =>
          ed
            .chain()
            .focus()
            .insertContent({
              type: 'tabs',
              content: [
                {
                  type: 'tabItem',
                  attrs: { label: 'Classroom' },
                  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'In-person lab sessions...' }] }],
                },
                {
                  type: 'tabItem',
                  attrs: { label: 'Online' },
                  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Live interactive classes...' }] }],
                },
              ],
            })
            .run(),
      },
      {
        id: 'columns',
        label: '2 Columns',
        description: 'Side-by-side layout',
        keywords: ['columns', 'grid', 'split'],
        icon: Columns2,
        action: (ed) =>
          ed
            .chain()
            .focus()
            .insertContent({
              type: 'columns',
              attrs: { cols: 2 },
              content: [
                { type: 'column', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Left column' }] }] },
                { type: 'column', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Right column' }] }] },
              ],
            })
            .run(),
      },
      {
        id: 'button',
        label: 'Counselling Button',
        description: 'Button opening Book Counselling modal',
        keywords: ['button', 'cta', 'counselling', 'book'],
        icon: MousePointerClick,
        action: (ed) =>
          ed
            .chain()
            .focus()
            .insertContent({
              type: 'button',
              attrs: { label: 'Book Free Counselling', href: 'action:open-counselling', variant: 'primary' },
            })
            .run(),
      },
      {
        id: 'ctaBox',
        label: 'CTA Box',
        description: 'Highlighted call-to-action card',
        keywords: ['cta', 'banner', 'card'],
        icon: MousePointerClick,
        action: (ed) =>
          ed
            .chain()
            .focus()
            .insertContent({
              type: 'ctaBox',
              attrs: {
                title: 'Need Guidance Choosing a Course?',
                description: 'Speak with our career counsellor at {{centre.name}}.',
                buttonLabel: 'Book Free Counselling',
                buttonHref: 'action:open-counselling',
              },
            })
            .run(),
      },
      {
        id: 'toc',
        label: 'Table of Contents',
        description: 'Auto-generated from headings',
        keywords: ['toc', 'contents', 'outline'],
        icon: ListTree,
        action: (ed) => ed.chain().focus().insertContent({ type: 'toc' }).run(),
      },
      {
        id: 'statsRow',
        label: 'Stats Row',
        description: 'Key numbers row',
        keywords: ['stats', 'numbers', 'metrics'],
        icon: BarChart3,
        action: (ed) => ed.chain().focus().insertContent({ type: 'statsRow' }).run(),
      },
      {
        id: 'iconList',
        label: 'Icon Checklist',
        description: 'Feature list with checkmarks',
        keywords: ['icon', 'checklist', 'features'],
        icon: CheckCircle2,
        action: (ed) => ed.chain().focus().insertContent({ type: 'iconList' }).run(),
      },
      {
        id: 'table',
        label: 'Table',
        description: '3x3 data table',
        keywords: ['table', 'grid'],
        icon: TableIcon,
        action: (ed) => ed.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
      },
      {
        id: 'divider',
        label: 'Divider',
        description: 'Horizontal rule',
        keywords: ['hr', 'divider', 'line'],
        icon: Minus,
        action: (ed) => ed.chain().focus().setHorizontalRule().run(),
      },
      {
        id: 'htmlEmbed',
        label: 'HTML Embed',
        description: 'Raw HTML snippet',
        keywords: ['html', 'embed', 'code'],
        icon: Code2,
        action: (ed) => {
          const html = window.prompt('Paste HTML snippet:');
          if (html) ed.chain().focus().insertContent({ type: 'htmlEmbed', attrs: { html } }).run();
        },
      },
    ],
    [],
  );

  const filteredSlash = useMemo(() => {
    const q = slashQuery.trim().toLowerCase();
    if (!q) return slashCommands;
    return slashCommands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.keywords.some((k) => k.includes(q)),
    );
  }, [slashCommands, slashQuery]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: (value as Record<string, unknown>) || { type: 'doc', content: [{ type: 'paragraph' }] },
    editable: !readOnly,
    editorProps: {
      transformPastedHTML(html) {
        return cleanPastedHtml(html);
      },
      handleDrop: (_view, event) => {
        const file = event.dataTransfer?.files?.[0];
        if (file && file.type.startsWith('image/') && onImageDrop) {
          event.preventDefault();
          onImageDrop(file).then((url) => {
            if (url && editor) {
              editor.chain().focus().setImage({ src: url }).run();
            }
          });
          return true;
        }
        return false;
      },
      handleKeyDown: (_view, event) => {
        if (slashOpen) {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setSlashIndex((i) => (i + 1) % Math.max(1, filteredSlash.length));
            return true;
          }
          if (event.key === 'ArrowUp') {
            event.preventDefault();
            setSlashIndex((i) => (i - 1 + Math.max(1, filteredSlash.length)) % Math.max(1, filteredSlash.length));
            return true;
          }
          if (event.key === 'Enter' && filteredSlash.length > 0) {
            event.preventDefault();
            const cmd = filteredSlash[slashIndex] ?? filteredSlash[0];
            if (cmd && editor) {
              runSlashCommand(cmd);
            }
            return true;
          }
          if (event.key === 'Escape') {
            setSlashOpen(false);
            return true;
          }
        }
        return false;
      },
    },
    onUpdate: ({ editor: ed }) => {
      const json = ed.getJSON();
      onChange(json);

      // Update stats
      const text = ed.getText().trim();
      const words = text ? text.split(/\s+/).length : 0;
      const chars = text.length;
      setStats({ words, chars, readingMin: Math.max(1, Math.ceil(words / 200)) });

      // Check H4 before H2/H3
      let seenH2OrH3 = false;
      let badH4 = false;
      ed.state.doc.descendants((node) => {
        if (node.type.name === 'heading') {
          const lvl = Number(node.attrs.level);
          if (lvl === 2 || lvl === 3) seenH2OrH3 = true;
          if (lvl === 4 && !seenH2OrH3) badH4 = true;
        }
      });
      setH4Warning(badH4);

      // Detect slash trigger at cursor
      if (isFullLike) {
        const { from } = ed.state.selection;
        const textBefore = ed.state.doc.textBetween(Math.max(0, from - 24), from, '\n', ' ');
        const match = textBefore.match(/(?:^|\s)\/([a-zA-Z0-9-]*)$/);
        if (match) {
          setSlashQuery(match[1] ?? '');
          setSlashIndex(0);
          setSlashOpen(true);
        } else if (slashOpen) {
          setSlashOpen(false);
        }
      }
    },
  });

  // ONLY reset content when docId changes — never on every value prop change (prevents cursor jump)
  useEffect(() => {
    if (!editor) return;
    if (docId !== undefined && docId !== lastDocIdRef.current) {
      lastDocIdRef.current = docId;
      editor.commands.setContent((value as Record<string, unknown>) || { type: 'doc', content: [{ type: 'paragraph' }] });
    }
  }, [docId, editor, value]);

  const runSlashCommand = (cmd: SlashCommandItem) => {
    if (!editor) return;
    const { from } = editor.state.selection;
    const textBefore = editor.state.doc.textBetween(Math.max(0, from - 24), from, '\n', ' ');
    const match = textBefore.match(/(\/[a-zA-Z0-9-]*)$/);
    if (match?.[1]) {
      editor.chain().focus().deleteRange({ from: from - match[1].length, to: from }).run();
    }
    cmd.action(editor);
    setSlashOpen(false);
  };

  if (!editor) return null;

  const preventFocusLoss = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div className={`border border-slate-200 rounded-xl bg-white overflow-hidden relative ${className}`}>
      {/* Toolbar */}
      {!readOnly && (
        <div className="flex flex-wrap items-center gap-1 px-2.5 py-2 border-b border-slate-200 bg-slate-50">
          <ToolbarBtn
            active={editor.isActive('bold')}
            onMouseDown={preventFocusLoss}
            onClick={() => editor.chain().focus().toggleBold().run()}
            title="Bold"
          >
            <Bold className="w-4 h-4" />
          </ToolbarBtn>
          <ToolbarBtn
            active={editor.isActive('italic')}
            onMouseDown={preventFocusLoss}
            onClick={() => editor.chain().focus().toggleItalic().run()}
            title="Italic"
          >
            <Italic className="w-4 h-4" />
          </ToolbarBtn>
          <ToolbarBtn
            active={editor.isActive('underline')}
            onMouseDown={preventFocusLoss}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            title="Underline"
          >
            <UnderlineIcon className="w-4 h-4" />
          </ToolbarBtn>
          <ToolbarBtn
            active={editor.isActive('strike')}
            onMouseDown={preventFocusLoss}
            onClick={() => editor.chain().focus().toggleStrike().run()}
            title="Strikethrough"
          >
            <Strikethrough className="w-4 h-4" />
          </ToolbarBtn>
          <ToolbarBtn
            active={editor.isActive('code')}
            onMouseDown={preventFocusLoss}
            onClick={() => editor.chain().focus().toggleCode().run()}
            title="Inline Code"
          >
            <Code className="w-4 h-4" />
          </ToolbarBtn>
          <ToolbarBtn
            active={editor.isActive('link')}
            onMouseDown={preventFocusLoss}
            onClick={() => {
              const prev = editor.getAttributes('link').href || '';
              const url = window.prompt('Enter URL (or action:open-counselling):', prev);
              if (url === null) return;
              if (url === '') {
                editor.chain().focus().unsetLink().run();
              } else {
                editor.chain().focus().setLink({ href: url }).run();
              }
            }}
            title="Link"
          >
            <Link2 className="w-4 h-4" />
          </ToolbarBtn>

          {!isMinimalLike && (
            <>
              <div className="w-px h-5 bg-slate-200 mx-1" />
              <ToolbarBtn
                active={editor.isActive('heading', { level: 2 })}
                onMouseDown={preventFocusLoss}
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                title="Heading 2"
              >
                <Heading2 className="w-4 h-4" />
              </ToolbarBtn>
              <ToolbarBtn
                active={editor.isActive('heading', { level: 3 })}
                onMouseDown={preventFocusLoss}
                onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                title="Heading 3"
              >
                <Heading3 className="w-4 h-4" />
              </ToolbarBtn>
              <ToolbarBtn
                active={editor.isActive('heading', { level: 4 })}
                onMouseDown={preventFocusLoss}
                onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}
                title="Heading 4"
              >
                <Heading4 className="w-4 h-4" />
              </ToolbarBtn>
              <ToolbarBtn
                active={editor.isActive('bulletList')}
                onMouseDown={preventFocusLoss}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                title="Bullet List"
              >
                <List className="w-4 h-4" />
              </ToolbarBtn>
              <ToolbarBtn
                active={editor.isActive('orderedList')}
                onMouseDown={preventFocusLoss}
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                title="Numbered List"
              >
                <ListOrdered className="w-4 h-4" />
              </ToolbarBtn>
              <ToolbarBtn
                active={editor.isActive('blockquote')}
                onMouseDown={preventFocusLoss}
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                title="Quote"
              >
                <Quote className="w-4 h-4" />
              </ToolbarBtn>
            </>
          )}

          {isFullLike && (
            <>
              <div className="w-px h-5 bg-slate-200 mx-1" />
              <ToolbarBtn
                active={editor.isActive('taskList')}
                onMouseDown={preventFocusLoss}
                onClick={() => editor.chain().focus().toggleTaskList().run()}
                title="Checklist"
              >
                <CheckSquare className="w-4 h-4" />
              </ToolbarBtn>
              <ToolbarBtn
                active={false}
                onMouseDown={preventFocusLoss}
                onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
                title="Insert Table"
              >
                <TableIcon className="w-4 h-4" />
              </ToolbarBtn>
              {onOpenMediaPicker && (
                <ToolbarBtn
                  active={false}
                  onMouseDown={preventFocusLoss}
                  onClick={() =>
                    onOpenMediaPicker((media) => {
                      editor.chain().focus().setImage({ src: media.url, alt: media.alt || '' }).run();
                    })
                  }
                  title="Insert Image"
                >
                  <ImageIcon className="w-4 h-4" />
                </ToolbarBtn>
              )}
            </>
          )}

          {/* Insert variable dropdown */}
          <div className="relative ml-auto">
            <button
              type="button"
              onMouseDown={preventFocusLoss}
              onClick={() => setVarsMenuOpen((o) => !o)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100"
            >
              <Braces className="w-3.5 h-3.5" /> Insert variable ▾
            </button>
            {varsMenuOpen && (
              <div className="absolute right-0 mt-1 w-56 bg-white border border-slate-200 rounded-lg shadow-lg z-30 py-1 max-h-64 overflow-y-auto">
                {CENTRE_VARIABLES.map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    onMouseDown={preventFocusLoss}
                    onClick={() => {
                      editor.chain().focus().insertContent({ type: 'variableChip', attrs: { name: v.key } }).run();
                      setVarsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-50 flex items-center justify-between"
                  >
                    <span className="font-medium text-slate-800">{v.label}</span>
                    <span className="font-mono text-[10px] text-slate-400">{`{{${v.key}}}`}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Editor Surface */}
      <div className="relative">
        <EditorContent
          editor={editor}
          className="prose prose-sm max-w-none p-4 min-h-[160px] focus:outline-none [&_.ProseMirror]:outline-none [&_.ProseMirror]:min-h-[140px]"
        />

        {/* Slash Command Palette */}
        {slashOpen && filteredSlash.length > 0 && (
          <div className="absolute left-4 top-12 z-40 w-72 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 max-h-72 overflow-y-auto">
            <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Insert Block
            </div>
            {filteredSlash.map((cmd, idx) => {
              const Icon = cmd.icon;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => runSlashCommand(cmd)}
                  className={`w-full text-left px-3 py-2 flex items-center gap-2.5 text-xs ${
                    idx === slashIndex ? 'bg-blue-50 text-blue-700' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <div>
                    <div className="font-medium">{cmd.label}</div>
                    <div className="text-[10px] text-slate-400">{cmd.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Status Footer */}
      {!isMinimalLike && (
        <div className="px-3 py-1.5 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <FileText className="w-3 h-3" /> {stats.words} words ({stats.chars} chars)
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" /> {stats.readingMin} min read
            </span>
          </div>
          <div className="flex items-center gap-3">
            {h4Warning && (
              <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                <AlertTriangle className="w-3 h-3" /> H4 used before H2/H3
              </span>
            )}
            {stats.words > 2000 && (
              <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                <AlertTriangle className="w-3 h-3" /> Long article (&gt;2000 words)
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ToolbarBtn({
  active,
  onClick,
  onMouseDown,
  title,
  children,
}: {
  active: boolean;
  onClick: () => void;
  onMouseDown: (e: React.MouseEvent) => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={onMouseDown}
      onClick={onClick}
      className={`p-1.5 rounded text-xs transition-colors ${
        active ? 'bg-blue-100 text-blue-700' : 'text-slate-600 hover:bg-slate-200/70'
      }`}
    >
      {children}
    </button>
  );
}

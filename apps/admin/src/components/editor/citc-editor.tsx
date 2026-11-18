'use client';
// apps/admin/src/components/editor/citc-editor.tsx

import React, { useState, useEffect, useRef } from 'react';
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
import { cleanPastedHtml } from './paste-cleanup';
import { api } from '@/lib/api';
import { MediaLibraryModal } from '@/components/media/MediaLibraryModal';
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
  Info,
  Clock,
  FileText,
  AlertTriangle,
} from 'lucide-react';

export type EditorProfile = 'full' | 'basic' | 'minimal';

export interface CitcEditorProps {
  value: unknown; // TipTap JSON
  onChange: (json: unknown) => void;
  profile?: EditorProfile;
  placeholder?: string;
  className?: string;
  readOnly?: boolean;
}

export function CitcEditor({
  value,
  onChange,
  profile = 'full',
  placeholder = 'Write content or press "/" for blocks...',
  className = '',
  readOnly = false,
}: CitcEditorProps) {
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);
  const [slashQuery, setSlashQuery] = useState('');
  const [slashIndex, setSlashIndex] = useState(0);
  const [h4Warning, setH4Warning] = useState(false);
  const [showMediaLibrary, setShowMediaLibrary] = useState(false);

  // Setup extensions based on profile
  const extensions = [
    StarterKit.configure({
      heading: profile !== 'minimal' ? { levels: [2, 3, 4] } : false,
      bulletList: profile === 'minimal' ? false : undefined,
      orderedList: profile === 'minimal' ? false : undefined,
      blockquote: profile === 'minimal' ? false : undefined,
      codeBlock: profile !== 'full' ? false : undefined,
    }),
    Link.configure({
      openOnClick: false,
      HTMLAttributes: {
        class: 'text-blue-600 underline underline-offset-4',
      },
    }),
    Underline,
    Highlight.configure({ multicolor: true }),
    TextStyle,
    ...(profile === 'full'
      ? [
          Table.configure({ resizable: true }),
          TableRow,
          TableHeader,
          TableCell,
          TaskList,
          TaskItem.configure({ nested: true }),
          Image.configure({ inline: false, allowBase64: true }),
        ]
      : []),
  ];

  const editor = useEditor({
    extensions,
    content: (value as Record<string, unknown>) || { type: 'doc', content: [] },
    editable: !readOnly,
    editorProps: {
      transformPastedHTML(html) {
        return cleanPastedHtml(html);
      },
      handleDrop: (view, event) => {
        const hasFiles = event.dataTransfer?.files?.length;
        if (hasFiles) {
          const file = event.dataTransfer?.files[0];
          if (file && file.type.startsWith('image/')) {
            event.preventDefault();
            const formData = new FormData();
            formData.append('file', file);
            formData.append('folder', 'editor');
            api
              .upload<any>('/admin/media/upload', formData)
              .then((res) => {
                const item = res.data || res;
                const url =
                  item.url ||
                  item.variants?.[0]?.url ||
                  `/uploads/editor/${item.filename}`;
                const imageNode = view.state.schema.nodes.image;
                if (imageNode) {
                  view.dispatch(
                    view.state.tr.replaceSelectionWith(
                      imageNode.create({
                        src: url,
                        alt: item.alt || item.filename,
                      }),
                    ),
                  );
                }
              })
              .catch((err) => console.error('Image drop upload failed:', err));
            return true;
          }
        }
        return false;
      },
      handlePaste: (view, event) => {
        const file = event.clipboardData?.files?.[0];
        if (file && file.type.startsWith('image/')) {
          event.preventDefault();
          const formData = new FormData();
          formData.append('file', file);
          formData.append('folder', 'editor');
          api
            .upload<any>('/admin/media/upload', formData)
            .then((res) => {
              const item = res.data || res;
              const url =
                item.url ||
                item.variants?.[0]?.url ||
                `/uploads/editor/${item.filename}`;
              const imageNode = view.state.schema.nodes.image;
              if (imageNode) {
                view.dispatch(
                  view.state.tr.replaceSelectionWith(
                    imageNode.create({
                      src: url,
                      alt: item.alt || item.filename,
                    }),
                  ),
                );
              }
            })
            .catch((err) => console.error('Image paste upload failed:', err));
          return true;
        }
        return false;
      },
      attributes: {
        class:
          'min-h-[220px] p-4 focus:outline-none prose prose-slate max-w-none text-slate-800 text-sm leading-relaxed',
      },
    },
    onUpdate: ({ editor }) => {
      const json = editor.getJSON();
      onChange(json);

      // Check heading hierarchy: warn if H4 exists without an H3 preceding it
      if (profile === 'full') {
        const text = JSON.stringify(json);
        const hasH4 = text.includes('"level":4');
        const hasH3 = text.includes('"level":3');
        setH4Warning(hasH4 && !hasH3);
      }
    },
  });

  // Keep external updates in sync
  useEffect(() => {
    if (editor && value && JSON.stringify(value) !== JSON.stringify(editor.getJSON())) {
      editor.commands.setContent(value as Record<string, unknown>);
    }
  }, [value, editor]);

  if (!editor) {
    return (
      <div className="min-h-[220px] rounded-lg border border-slate-200 bg-slate-50 animate-pulse flex items-center justify-center text-xs text-slate-400">
        Loading CITC Editor...
      </div>
    );
  }

  // Calculate word count & reading time
  const fullText = editor.getText();
  const wordCount = fullText.trim().split(/\s+/).filter(Boolean).length;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  // Slash commands registry
  const slashCommands = [
    {
      title: 'Heading 2',
      description: 'Major section heading',
      icon: <Heading2 className="w-4 h-4 text-blue-600" />,
      action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      title: 'Heading 3',
      description: 'Sub-section heading',
      icon: <Heading3 className="w-4 h-4 text-blue-600" />,
      action: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    {
      title: 'Heading 4',
      description: 'Minor subsection',
      icon: <Heading4 className="w-4 h-4 text-blue-600" />,
      action: () => editor.chain().focus().toggleHeading({ level: 4 }).run(),
    },
    {
      title: 'Bullet List',
      description: 'Create an unnumbered list',
      icon: <List className="w-4 h-4 text-slate-600" />,
      action: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      title: 'Numbered List',
      description: 'Create an ordered sequential list',
      icon: <ListOrdered className="w-4 h-4 text-slate-600" />,
      action: () => editor.chain().focus().toggleOrderedList().run(),
    },
    ...(profile === 'full'
      ? [
          {
            title: 'Task Check List',
            description: 'Checkable to-do items',
            icon: <CheckSquare className="w-4 h-4 text-emerald-600" />,
            action: () => editor.chain().focus().toggleTaskList().run(),
          },
          {
            title: 'Quote',
            description: 'Capture a notable quote or citation',
            icon: <Quote className="w-4 h-4 text-purple-600" />,
            action: () => editor.chain().focus().toggleBlockquote().run(),
          },
          {
            title: 'Code Block',
            description: 'Syntax-highlighted technical code',
            icon: <Code className="w-4 h-4 text-pink-600" />,
            action: () => editor.chain().focus().toggleCodeBlock().run(),
          },
          {
            title: 'Table',
            description: 'Insert a 3x3 responsive table',
            icon: <TableIcon className="w-4 h-4 text-indigo-600" />,
            action: () =>
              editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
          },
          {
            title: 'Image / Media Asset',
            description: 'Insert an image from library or upload',
            icon: <ImageIcon className="w-4 h-4 text-amber-600" />,
            action: () => setShowMediaLibrary(true),
          },
        ]
      : []),
  ];

  const filteredCommands = slashCommands.filter(
    (c) =>
      c.title.toLowerCase().includes(slashQuery.toLowerCase()) ||
      c.description.toLowerCase().includes(slashQuery.toLowerCase()),
  );

  const handleLinkPrompt = () => {
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('Enter link URL (e.g. /services or https://...):', previousUrl);
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col ${className}`}
    >
      {/* 1. TOP TOOLBAR */}
      {!readOnly && (
        <div className="flex flex-wrap items-center justify-between gap-1 px-3 py-2 border-b border-slate-200 bg-slate-50 text-slate-700 text-xs">
          <div className="flex flex-wrap items-center gap-1">
            {/* Formatting buttons */}
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={`p-1.5 rounded hover:bg-slate-200 transition-colors ${
                editor.isActive('bold') ? 'bg-slate-200 text-slate-900 font-bold' : ''
              }`}
              title="Bold (Ctrl+B)"
              aria-label="Bold"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={`p-1.5 rounded hover:bg-slate-200 transition-colors ${
                editor.isActive('italic') ? 'bg-slate-200 text-slate-900 font-bold' : ''
              }`}
              title="Italic (Ctrl+I)"
              aria-label="Italic"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              className={`p-1.5 rounded hover:bg-slate-200 transition-colors ${
                editor.isActive('underline') ? 'bg-slate-200 text-slate-900 font-bold' : ''
              }`}
              title="Underline (Ctrl+U)"
              aria-label="Underline"
            >
              <UnderlineIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleStrike().run()}
              className={`p-1.5 rounded hover:bg-slate-200 transition-colors ${
                editor.isActive('strike') ? 'bg-slate-200 text-slate-900' : ''
              }`}
              title="Strikethrough"
              aria-label="Strikethrough"
            >
              <Strikethrough className="w-3.5 h-3.5" />
            </button>

            <div className="w-px h-4 bg-slate-300 mx-1" />

            {/* Headings */}
            {profile !== 'minimal' && (
              <>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                  className={`px-2 py-1 rounded font-bold hover:bg-slate-200 transition-colors ${
                    editor.isActive('heading', { level: 2 }) ? 'bg-slate-200 text-blue-600' : ''
                  }`}
                  title="Heading 2"
                >
                  H2
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                  className={`px-2 py-1 rounded font-bold hover:bg-slate-200 transition-colors ${
                    editor.isActive('heading', { level: 3 }) ? 'bg-slate-200 text-blue-600' : ''
                  }`}
                  title="Heading 3"
                >
                  H3
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}
                  className={`px-2 py-1 rounded font-bold hover:bg-slate-200 transition-colors ${
                    editor.isActive('heading', { level: 4 }) ? 'bg-slate-200 text-blue-600' : ''
                  }`}
                  title="Heading 4"
                >
                  H4
                </button>
                <div className="w-px h-4 bg-slate-300 mx-1" />
              </>
            )}

            {/* Lists */}
            {profile !== 'minimal' && (
              <>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleBulletList().run()}
                  className={`p-1.5 rounded hover:bg-slate-200 transition-colors ${
                    editor.isActive('bulletList') ? 'bg-slate-200 text-slate-900' : ''
                  }`}
                  title="Bullet List"
                  aria-label="Bullet List"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleOrderedList().run()}
                  className={`p-1.5 rounded hover:bg-slate-200 transition-colors ${
                    editor.isActive('orderedList') ? 'bg-slate-200 text-slate-900' : ''
                  }`}
                  title="Numbered List"
                  aria-label="Numbered List"
                >
                  <ListOrdered className="w-3.5 h-3.5" />
                </button>
                <div className="w-px h-4 bg-slate-300 mx-1" />
              </>
            )}

            {/* Link & Highlight & Image */}
            <button
              type="button"
              onClick={handleLinkPrompt}
              className={`p-1.5 rounded hover:bg-slate-200 transition-colors ${
                editor.isActive('link') ? 'bg-blue-100 text-blue-700' : ''
              }`}
              title="Add Link"
              aria-label="Add Link"
            >
              <Link2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleHighlight().run()}
              className={`p-1.5 rounded hover:bg-slate-200 transition-colors ${
                editor.isActive('highlight') ? 'bg-amber-200 text-amber-900' : ''
              }`}
              title="Highlight"
              aria-label="Highlight"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowMediaLibrary(true)}
              className="p-1.5 rounded hover:bg-slate-200 transition-colors text-slate-700"
              title="Insert Image / Asset"
              aria-label="Insert Image"
            >
              <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
            </button>
          </div>

          {/* Word Stats badge */}
          <div className="flex items-center gap-3 text-[11px] text-slate-500 font-medium">
            <span className="flex items-center gap-1">
              <FileText className="w-3 h-3 text-slate-400" />
              {wordCount} words
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-slate-400" />
              ~{readingTime} min read
            </span>
          </div>
        </div>
      )}

      {/* Heading hierarchy alert */}
      {h4Warning && (
        <div className="px-3 py-1.5 bg-amber-50 border-b border-amber-200 text-[11px] text-amber-800 flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>Heading hierarchy warning: Heading 4 (H4) is used without a preceding H3.</span>
        </div>
      )}

      {/* 2. EDITOR CONTENT AREA */}
      <div className="relative flex-1 bg-white">
        <EditorContent editor={editor} />
      </div>

      {/* Bottom status hint */}
      <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-400">
        <span>Type <kbd className="px-1 py-0.5 bg-white border border-slate-300 rounded font-mono text-[10px]">Ctrl+B</kbd> for bold, <kbd className="px-1 py-0.5 bg-white border border-slate-300 rounded font-mono text-[10px]">Ctrl+I</kbd> for italic</span>
        <span>Profile: <strong className="text-slate-600 uppercase font-semibold">{profile}</strong></span>
      </div>

      {/* Media Library Picker Modal */}
      {showMediaLibrary && (
        <MediaLibraryModal
          accept="image"
          onSelect={(media) => {
            const url =
              media.url ||
              (media.variants && media.variants[0]?.url) ||
              `/uploads/library/${media.filename}`;
            editor
              .chain()
              .focus()
              .setImage({ src: url, alt: media.alt || media.filename })
              .run();
            setShowMediaLibrary(false);
          }}
          onClose={() => setShowMediaLibrary(false)}
        />
      )}
    </div>
  );
}

'use client';
// apps/admin/src/app/(dashboard)/pages/[id]/builder/page.tsx

import React, { use, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { apiRequest, ApiError } from '@/lib/api';
import {
  SECTION_DEFINITIONS,
  type SectionInstance,
  type SectionType,
} from '@citc/shared';
import {
  ArrowLeft,
  Save,
  Send,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  ChevronUp,
  ChevronDown,
  Plus,
  Undo2,
  Redo2,
  Laptop,
  Tablet,
  Smartphone,
  Monitor,
  Maximize2,
  Check,
  AlertTriangle,
  Loader2,
  Search,
} from 'lucide-react';
import { builderStore, useBuilderStore, type BuilderDevice, type BuilderPageData } from '@/features/builder/store';
import { FieldRenderer } from '@/features/builder/fields/FieldRenderer';
import { loadDraftBackup, saveDraftBackup, clearDraftBackup } from '@/features/builder/idb-backup';

const DEVICE_WIDTHS: Record<BuilderDevice, string> = {
  mobile: '375px',
  tablet: '768px',
  laptop: '1280px',
  desktop: '1440px',
  wide: '100%',
};

function resolveWebBaseUrl(apiSiteUrl?: string): string {
  if (apiSiteUrl) return apiSiteUrl.replace(/\/+$/, '');
  if (process.env.NEXT_PUBLIC_WEB_URL) return process.env.NEXT_PUBLIC_WEB_URL.replace(/\/+$/, '');
  if (typeof window !== 'undefined') {
    const { protocol, hostname, port } = window.location;
    if (port === '3001') return `${protocol}//${hostname}:3000`;
    if (hostname.startsWith('admin.')) return `${protocol}//${hostname.slice(6)}`;
    return window.location.origin;
  }
  return '';
}

export default function PageBuilderV3Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const state = useBuilderStore();
  const [loading, setLoading] = useState(true);
  const [leftTab, setLeftTab] = useState<'sections' | 'add'>('sections');
  const [mobilePane, setMobilePane] = useState<'sections' | 'preview' | 'inspector'>('preview');
  const [inspectorTab, setInspectorTab] = useState<'content' | 'design' | 'advanced'>('content');
  const [sectionSearch, setSectionSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [restoreBanner, setRestoreBanner] = useState<SectionInstance[] | null>(null);
  const [publishing, setPublishing] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const iframeReadyRef = useRef(false);

  // 1. Load page & check IndexedDB backup
  const loadPage = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<BuilderPageData>(`/admin/pages/${id}`);
      builderStore.init(data);
      const backup = await loadDraftBackup(id);
      if (backup && backup.version >= (data.version ?? 0) && backup.sections.length > 0) {
        const currentJson = JSON.stringify((data.draft?.length ? data.draft : data.sections) || []);
        if (JSON.stringify(backup.sections) !== currentJson) {
          setRestoreBanner(backup.sections);
        }
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load page');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPage();
  }, [id]);

  // 2. Sync sections to preview iframe via postMessage
  useEffect(() => {
    if (!iframeReadyRef.current || !iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      { type: 'builder:patch', sections: state.sections },
      '*',
    );
    iframeRef.current.contentWindow.postMessage(
      { type: 'builder:select', selectedId: state.selectedId },
      '*',
    );
  }, [state.sections, state.selectedId]);

  // 3. Listen to preview iframe messages
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const d = e.data as { type?: string; sectionId?: string };
      if (!d || typeof d !== 'object') return;
      if (d.type === 'builder:ready') {
        iframeReadyRef.current = true;
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'builder:load', sections: builderStore.getState().sections },
          '*',
        );
      }
      if (d.type === 'preview:click' && d.sectionId) {
        builderStore.selectSection(d.sectionId);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // 4. IndexedDB backup + debounced autosave (1.5s)
  const saveDraft = async () => {
    const cur = builderStore.getState();
    if (!cur.page || cur.saveState === 'saving' || cur.saveState === 'conflict') return;
    builderStore.markSaving();
    try {
      const res = await apiRequest<{ version?: number }>(`/admin/pages/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: cur.page.title,
          draft: cur.sections,
          version: cur.version,
        }),
      });
      builderStore.markSaved(res?.version);
      await clearDraftBackup(id);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        builderStore.markConflict();
      } else {
        builderStore.markOffline();
        setError(err instanceof ApiError ? err.message : 'Autosave failed');
      }
    }
  };

  useEffect(() => {
    if (!state.dirty) return;
    saveDraftBackup(id, state.sections, state.version);
    const timer = setTimeout(() => {
      saveDraft();
    }, 1500);
    return () => clearTimeout(timer);
  }, [state.sections, state.dirty, state.page?.title]);

  // 5. Leave-page guard
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (builderStore.getState().dirty) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  // 6. Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveDraft();
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        builderStore.redo();
      } else if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        builderStore.undo();
      } else if (mod && e.key.toLowerCase() === 'd' && state.selectedId) {
        e.preventDefault();
        builderStore.duplicateSection(state.selectedId);
      } else if (e.key === 'Escape') {
        builderStore.selectSection(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.selectedId]);

  const handlePublish = async () => {
    setPublishing(true);
    try {
      await saveDraft();
      await apiRequest(`/admin/pages/${id}/publish`, { method: 'POST' });
      await loadPage();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Publish failed');
    } finally {
      setPublishing(false);
    }
  };

  const selectedSection = useMemo(
    () => state.sections.find((s) => s.id === state.selectedId) || null,
    [state.sections, state.selectedId],
  );
  const selectedDef = selectedSection ? SECTION_DEFINITIONS[selectedSection.type] : null;

  const catalogEntries = useMemo(() => {
    const q = sectionSearch.trim().toLowerCase();
    return Object.values(SECTION_DEFINITIONS).filter(
      (d) =>
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.type.toLowerCase().includes(q),
    );
  }, [sectionSearch]);

  const webBaseUrl = useMemo(() => resolveWebBaseUrl(state.page?.siteUrl), [state.page?.siteUrl]);

  if (loading) {
    return (
      <div className="h-[80vh] flex items-center justify-center text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading Page Builder v3...
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[60] bg-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/pages" className="p-2 rounded-lg hover:bg-slate-100 text-slate-600">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <input
            type="text"
            value={state.page?.title || ''}
            onChange={(e) => builderStore.setTitle(e.target.value)}
            className="font-bold text-sm text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-500 rounded px-2 py-1 outline-none"
          />
          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600">
            {state.page?.status}
          </span>
        </div>

        {/* Device Switcher */}
        <div className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          {(
            [
              ['mobile', Smartphone, '375px'],
              ['tablet', Tablet, '768px'],
              ['laptop', Laptop, '1280px'],
              ['desktop', Monitor, '1440px'],
              ['wide', Maximize2, '100%'],
            ] as const
          ).map(([dev, Icon, label]) => (
            <button
              key={dev}
              type="button"
              title={label}
              onClick={() => builderStore.setDevice(dev)}
              className={`p-1.5 rounded text-xs ${
                state.device === dev ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={state.past.length === 0}
            onClick={() => builderStore.undo()}
            className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={state.future.length === 0}
            onClick={() => builderStore.redo()}
            className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30"
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <span className="text-xs text-slate-500 px-2 flex items-center gap-1">
            {state.saveState === 'saving' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {state.saveState === 'saved' && <Check className="w-3.5 h-3.5 text-emerald-600" />}
            {state.saveState === 'conflict' && <AlertTriangle className="w-3.5 h-3.5 text-red-600" />}
            {state.saveState}
          </span>

          <button
            type="button"
            onClick={saveDraft}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 bg-white rounded-lg text-xs font-medium hover:bg-slate-50"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
          <button
            type="button"
            disabled={publishing}
            onClick={handlePublish}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            {publishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            Publish
          </button>
        </div>
      </header>

      {/* Banners */}
      {restoreBanner && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center justify-between text-xs text-amber-900">
          <span>A newer local draft backup was found in this browser.</span>
          <div className="flex gap-2">
            <button
              onClick={() => {
                builderStore.replaceSectionsFromRestore(restoreBanner);
                setRestoreBanner(null);
              }}
              className="px-2.5 py-1 bg-amber-600 text-white rounded font-medium"
            >
              Restore
            </button>
            <button
              onClick={() => {
                clearDraftBackup(id);
                setRestoreBanner(null);
              }}
              className="px-2.5 py-1 border border-amber-300 rounded"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {state.saveState === 'conflict' && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2 flex items-center justify-between text-xs text-red-800">
          <span>409 Conflict: This page was updated elsewhere. Reload the latest version before continuing.</span>
          <button onClick={loadPage} className="px-3 py-1 bg-red-600 text-white rounded font-medium">
            Reload Latest
          </button>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2 text-xs text-red-700">{error}</div>
      )}

      {/* Mobile Pane Switcher (< lg) */}
      <div className="flex lg:hidden border-b border-slate-200 bg-white">
        {(['sections', 'preview', 'inspector'] as const).map((pane) => (
          <button
            key={pane}
            type="button"
            onClick={() => setMobilePane(pane)}
            className={`flex-1 py-2 text-xs font-semibold capitalize ${
              mobilePane === pane ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/40' : 'text-slate-500'
            }`}
          >
            {pane}
          </button>
        ))}
      </div>

      {/* Main 3-Pane Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel */}
        <aside
          className={`w-full lg:w-72 bg-white border-r border-slate-200 flex-col shrink-0 ${
            mobilePane === 'sections' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="flex border-b border-slate-200">
            <button
              onClick={() => setLeftTab('sections')}
              className={`flex-1 py-2.5 text-xs font-semibold ${
                leftTab === 'sections' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500'
              }`}
            >
              Sections ({state.sections.length})
            </button>
            <button
              onClick={() => setLeftTab('add')}
              className={`flex-1 py-2.5 text-xs font-semibold ${
                leftTab === 'add' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500'
              }`}
            >
              + Add Section
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {leftTab === 'sections' ? (
              state.sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  onClick={() => builderStore.selectSection(sec.id)}
                  className={`p-2.5 rounded-lg border text-xs cursor-pointer flex items-center justify-between gap-2 ${
                    state.selectedId === sec.id
                      ? 'border-blue-500 bg-blue-50/70'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 truncate">
                      {SECTION_DEFINITIONS[sec.type]?.title || sec.type}
                    </div>
                    <div className="text-[10px] text-slate-400">{sec.variant}</div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => builderStore.moveSection(idx, idx - 1)}
                      disabled={idx === 0}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => builderStore.moveSection(idx, idx + 1)}
                      disabled={idx === state.sections.length - 1}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => builderStore.toggleVisibility(sec.id)}
                      className="p-1 text-slate-400 hover:text-slate-700"
                    >
                      {sec.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-amber-600" />}
                    </button>
                    <button
                      onClick={() => builderStore.duplicateSection(sec.id)}
                      className="p-1 text-slate-400 hover:text-slate-700"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => builderStore.removeSection(sec.id)}
                      className="p-1 text-red-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search sections..."
                    value={sectionSearch}
                    onChange={(e) => setSectionSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                {catalogEntries.map((def) => (
                  <button
                    key={def.type}
                    type="button"
                    onClick={() => {
                      builderStore.addSection(def.type as SectionType);
                      setLeftTab('sections');
                    }}
                    className="w-full text-left p-2.5 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-slate-800">{def.title}</span>
                      <Plus className="w-3.5 h-3.5 text-blue-600" />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{def.description}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Center Preview Canvas */}
        <main
          className={`flex-1 overflow-auto p-2 sm:p-4 justify-center bg-slate-200/70 ${
            mobilePane === 'preview' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div
            style={{ width: DEVICE_WIDTHS[state.device], maxWidth: '100%' }}
            className="bg-white shadow-xl rounded-lg overflow-hidden transition-all duration-200 h-full min-h-[600px]"
          >
            {webBaseUrl && (
              <iframe
                ref={iframeRef}
                src={`${webBaseUrl}/builder-preview?pageId=${id}`}
                className="w-full h-full border-0"
                title="Page Builder Live Preview"
              />
            )}
          </div>
        </main>

        {/* Right Inspector */}
        <aside
          className={`w-full lg:w-80 bg-white border-l border-slate-200 flex-col shrink-0 ${
            mobilePane === 'inspector' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {selectedSection && selectedDef ? (
            <>
              <div className="flex border-b border-slate-200">
                {(['content', 'design', 'advanced'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setInspectorTab(t)}
                    className={`flex-1 py-2.5 text-xs font-semibold capitalize ${
                      inspectorTab === t ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {inspectorTab === 'content' && (
                  <FieldRenderer
                    fields={selectedDef.fields || []}
                    content={(selectedSection.content as Record<string, unknown>) || {}}
                    onChange={(path, val) => builderStore.updateField(selectedSection.id, path, val)}
                  />
                )}

                {inspectorTab === 'design' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Variant</label>
                      <select
                        value={selectedSection.variant}
                        onChange={(e) => builderStore.updateVariant(selectedSection.id, e.target.value)}
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                      >
                        {(selectedDef.variants || []).map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Padding Top</label>
                      <select
                        value={selectedSection.settings?.paddingTop || 'lg'}
                        onChange={(e) =>
                          builderStore.updateSettings(selectedSection.id, {
                            paddingTop: e.target.value as 'none' | 'sm' | 'md' | 'lg' | 'xl',
                          })
                        }
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                      >
                        {['none', 'sm', 'md', 'lg', 'xl'].map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Padding Bottom</label>
                      <select
                        value={selectedSection.settings?.paddingBottom || 'lg'}
                        onChange={(e) =>
                          builderStore.updateSettings(selectedSection.id, {
                            paddingBottom: e.target.value as 'none' | 'sm' | 'md' | 'lg' | 'xl',
                          })
                        }
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                      >
                        {['none', 'sm', 'md', 'lg', 'xl'].map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {inspectorTab === 'advanced' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Anchor ID</label>
                      <input
                        type="text"
                        value={selectedSection.settings?.anchorId || ''}
                        onChange={(e) =>
                          builderStore.updateSettings(selectedSection.id, { anchorId: e.target.value })
                        }
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Custom CSS Class</label>
                      <input
                        type="text"
                        value={selectedSection.settings?.cssClass || ''}
                        onChange={(e) =>
                          builderStore.updateSettings(selectedSection.id, { cssClass: e.target.value })
                        }
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Section JSON</label>
                      <pre className="p-2 bg-slate-900 text-slate-100 rounded text-[10px] overflow-auto max-h-48">
                        {JSON.stringify(selectedSection, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-6 text-center text-xs text-slate-400">
              Select a section on the left or click in the preview to edit its properties.
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

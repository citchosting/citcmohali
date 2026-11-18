'use client';
// apps/admin/src/app/(dashboard)/pages/[id]/builder/page.tsx

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest, ApiError } from '@/lib/api';
import { MediaField } from '@/components/media/MediaField';
import {
  SECTION_DEFINITIONS,
  DEFAULT_SECTION_SETTINGS,
  type SectionType,
  type SectionInstance,
} from '@citc/shared';
import {
  ArrowLeft,
  Save,
  Send,
  Clock,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  ChevronUp,
  ChevronDown,
  Plus,
  Undo2,
  Redo2,
  History,
  Laptop,
  Tablet,
  Smartphone,
  Monitor,
  RefreshCw,
  ExternalLink,
  Check,
  AlertTriangle,
  Layers,
  Search,
  X,
  Calendar,
} from 'lucide-react';

interface PageData {
  id: string;
  title: string;
  slug: string;
  isHomepage: boolean;
  status: 'DRAFT' | 'PUBLISHED' | 'SCHEDULED' | 'ARCHIVED';
  template: string;
  draft: SectionInstance[];
  sections: SectionInstance[];
  publishedAt?: string;
  scheduledAt?: string;
  revisions?: Array<{ id: string; createdAt: string; note?: string }>;
}

export default function PageBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { activeSite } = useAuth();
  const siteId = activeSite?.siteId;

  // Page state
  const [page, setPage] = useState<PageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Undo / Redo history stack (up to 50 steps)
  const [history, setHistory] = useState<SectionInstance[][]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Selected section
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [activeInspectorTab, setActiveInspectorTab] = useState<'content' | 'design' | 'advanced'>('content');

  // Preview controls
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'tablet' | 'desktop' | 'wide'>('desktop');
  const [previewToken, setPreviewToken] = useState<string>('');

  // Modals & Drawers
  const [isAddSectionOpen, setIsAddSectionOpen] = useState(false);
  const [isRevisionsOpen, setIsRevisionsOpen] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [scheduleDateTime, setScheduleDateTime] = useState('');
  const [sectionFilterCategory, setSectionFilterCategory] = useState<string>('all');
  const [sectionSearchQuery, setSectionSearchQuery] = useState('');

  // 1. Fetch Page and Preview Token
  const fetchPage = async () => {
    if (!siteId) return;
    setLoading(true);
    try {
      const data = await apiRequest<PageData>(`/admin/pages/${id}`, { siteId });
      setPage(data);

      const initialSections = (data.draft?.length ? data.draft : data.sections) || [];
      setHistory([initialSections]);
      setHistoryIndex(0);

      if (initialSections.length > 0 && initialSections[0]) {
        setSelectedSectionId(initialSections[0].id);
      }

      // Fetch signed preview token for live iframe
      const tokenRes = await apiRequest<{ token: string }>(`/admin/pages/${id}/preview-token`, { siteId });
      setPreviewToken(tokenRes.token);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to load page';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPage();
  }, [siteId, id]);

  const currentSections = history[historyIndex] || [];
  const selectedSection = currentSections.find((s) => s.id === selectedSectionId);

  // History state updater
  const updateSectionsWithHistory = (newSections: SectionInstance[]) => {
    const updatedHistory = history.slice(0, historyIndex + 1);
    if (updatedHistory.length >= 50) updatedHistory.shift();
    setHistory([...updatedHistory, newSections]);
    setHistoryIndex(updatedHistory.length);
    setIsDirty(true);
  };

  // Undo / Redo
  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setIsDirty(true);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setIsDirty(true);
    }
  };

  // Keyboard shortcut listener (Cmd/Ctrl+S for save draft, Cmd/Ctrl+Z for undo/redo)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        handleSaveDraft(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          handleRedo();
        } else {
          e.preventDefault();
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentSections, siteId, page, historyIndex, history]);

  // Real-time postMessage to preview iframe
  useEffect(() => {
    const iframe = document.getElementById('page-builder-preview-iframe') as HTMLIFrameElement;
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.postMessage(
        {
          type: 'CITC_PREVIEW_UPDATE',
          pageId: id,
          sections: currentSections,
        },
        '*',
      );
    }
  }, [currentSections, id]);

  // Save Draft (called manually and by autosave)
  const handleSaveDraft = async (silent = false) => {
    if (!siteId || !page) return;
    if (!silent) setSaving(true);
    setError(null);
    try {
      await apiRequest(`/admin/pages/${page.id}`, {
        method: 'PUT',
        siteId,
        body: {
          draft: currentSections,
        },
      });
      setIsDirty(false);
      if (!silent) {
        setSuccess('Draft saved successfully.');
        setTimeout(() => setSuccess(null), 3000);
      }
      reloadPreview();
    } catch (err: unknown) {
      if (!silent) {
        const msg = err instanceof ApiError ? err.message : 'Failed to save draft';
        setError(msg);
      }
    } finally {
      if (!silent) setSaving(false);
    }
  };

  // Autosave every 10 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      handleSaveDraft(true);
    }, 10000);
    return () => clearInterval(timer);
  }, [currentSections, siteId, page]);

  // Publish Page
  const handlePublish = async () => {
    if (!siteId || !page) return;
    setPublishing(true);
    setError(null);
    try {
      // First persist current draft
      await apiRequest(`/admin/pages/${page.id}`, {
        method: 'PUT',
        siteId,
        body: { draft: currentSections },
      });

      // Call publish endpoint
      const published = await apiRequest<PageData>(`/admin/pages/${page.id}/publish`, {
        method: 'POST',
        siteId,
      });
      setPage(published);
      setIsDirty(false);
      setSuccess('Page published successfully and live site cache revalidated!');
      setTimeout(() => setSuccess(null), 3000);
      reloadPreview();
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to publish page';
      setError(msg);
    } finally {
      setPublishing(false);
    }
  };

  // Schedule Publish
  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteId || !page || !scheduleDateTime) return;
    setSaving(true);
    try {
      await apiRequest(`/admin/pages/${page.id}/schedule`, {
        method: 'POST',
        siteId,
        body: { scheduledAt: new Date(scheduleDateTime).toISOString() },
      });
      setIsScheduleOpen(false);
      setSuccess(`Page scheduled to publish at ${new Date(scheduleDateTime).toLocaleString()}`);
      setTimeout(() => setSuccess(null), 3000);
      fetchPage();
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to schedule publish';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  // Restore Revision
  const handleRestoreRevision = async (revId: string) => {
    if (!siteId || !page) return;
    if (!confirm('Are you sure you want to restore this historical revision into your draft?')) return;
    try {
      const updated = await apiRequest<PageData>(`/admin/pages/${page.id}/revisions/${revId}/restore`, {
        method: 'POST',
        siteId,
      });
      const restored = (updated.draft || []) as SectionInstance[];
      updateSectionsWithHistory(restored);
      setIsRevisionsOpen(false);
      setSuccess('Revision restored into draft.');
      setTimeout(() => setSuccess(null), 3000);
      reloadPreview();
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to restore revision';
      setError(msg);
    }
  };

  // Section List Actions
  const handleMoveSection = (index: number, direction: 'up' | 'down') => {
    const updated = [...currentSections];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= updated.length) return;
    const temp = updated[index];
    const target = updated[targetIdx];
    if (temp && target) {
      updated[index] = target;
      updated[targetIdx] = temp;
      updateSectionsWithHistory(updated);
    }
  };

  const handleToggleSectionEnabled = (secId: string) => {
    const updated = currentSections.map((s) =>
      s.id === secId ? { ...s, enabled: !s.enabled } : s,
    );
    updateSectionsWithHistory(updated);
  };

  const handleDuplicateSection = (sec: SectionInstance) => {
    const newSec: SectionInstance = {
      ...sec,
      id: `sec_${Date.now()}`,
    };
    const idx = currentSections.findIndex((s) => s.id === sec.id);
    const updated = [...currentSections];
    updated.splice(idx + 1, 0, newSec);
    updateSectionsWithHistory(updated);
    setSelectedSectionId(newSec.id);
  };

  const handleDeleteSection = (secId: string) => {
    if (currentSections.length <= 1) {
      alert('A page must have at least one section.');
      return;
    }
    const updated = currentSections.filter((s) => s.id !== secId);
    updateSectionsWithHistory(updated);
    if (selectedSectionId === secId && updated[0]) {
      setSelectedSectionId(updated[0].id);
    }
  };

  const handleAddSectionType = (type: SectionType) => {
    const def = SECTION_DEFINITIONS[type];
    if (!def) return;

    const newSec: SectionInstance = {
      id: `sec_${type}_${Date.now()}`,
      type,
      variant: def.defaultVariant,
      enabled: true,
      content: JSON.parse(JSON.stringify(def.defaultContent)),
      settings: JSON.parse(JSON.stringify(def.defaultSettings || DEFAULT_SECTION_SETTINGS)),
    };

    const updated = [...currentSections, newSec];
    updateSectionsWithHistory(updated);
    setSelectedSectionId(newSec.id);
    setIsAddSectionOpen(false);
  };

  // Update selected section properties
  const updateSelectedSection = (
    updater: (sec: SectionInstance) => SectionInstance,
  ) => {
    if (!selectedSectionId) return;
    const updated = currentSections.map((s) =>
      s.id === selectedSectionId ? updater(s) : s,
    );
    updateSectionsWithHistory(updated);
  };

  const reloadPreview = () => {
    const iframe = document.getElementById('page-builder-preview-iframe') as HTMLIFrameElement;
    if (iframe) iframe.src = iframe.src;
  };

  // Device width mapping for preview container
  const deviceWidthMap = {
    mobile: '360px',
    tablet: '768px',
    desktop: '1280px',
    wide: '100%',
  };

  if (loading && !page) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)] bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-sm font-medium text-slate-600">Loading Page Builder...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] -m-4 sm:-m-6 lg:-m-8 bg-slate-100 overflow-hidden">
      {/* 1. TOP ACTION BAR */}
      <header className="h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between shrink-0 z-30 shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            href="/pages"
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
            title="Back to Pages List"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-sm text-slate-900 leading-none">
                {page?.title || 'Loading Page...'}
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  page?.status === 'PUBLISHED'
                    ? 'bg-emerald-100 text-emerald-800'
                    : page?.status === 'SCHEDULED'
                    ? 'bg-purple-100 text-purple-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {page?.status || 'Draft'}
              </span>
              {isDirty && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  <span>Unsaved changes</span>
                </span>
              )}
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              /{page?.slug || ''}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Undo / Redo */}
          <div className="flex items-center bg-slate-100 rounded-lg p-0.5 mr-2">
            <button
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-30 rounded cursor-pointer"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-30 rounded cursor-pointer"
              title="Redo (Ctrl+Shift+Z)"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Revisions History Drawer button */}
          <button
            onClick={() => setIsRevisionsOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer shadow-xs"
          >
            <History className="w-3.5 h-3.5" />
            <span>Revisions</span>
          </button>

          {/* Save Draft */}
          <button
            onClick={() => handleSaveDraft(false)}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Draft'}</span>
          </button>

          {/* Schedule Publish */}
          <button
            onClick={() => setIsScheduleOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-purple-700 bg-purple-50 border border-purple-200 hover:bg-purple-100 rounded-lg transition-colors cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Schedule</span>
          </button>

          {/* Publish */}
          <button
            onClick={handlePublish}
            disabled={publishing}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer shadow-sm"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{publishing ? 'Publishing...' : 'Publish'}</span>
          </button>
        </div>
      </header>

      {/* Notifications */}
      {error && (
        <div className="bg-red-500 text-white text-xs font-semibold px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="font-bold">✕</button>
        </div>
      )}
      {success && (
        <div className="bg-emerald-600 text-white text-xs font-semibold px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess(null)} className="font-bold">✕</button>
        </div>
      )}

      {/* 2. THREE-PANE BODY */}
      <div className="flex-1 flex overflow-hidden">
        {/* PANE 1: LEFT SIDEBAR (SECTIONS LIST) - 280px */}
        <aside className="w-72 bg-white border-r border-slate-200 flex flex-col shrink-0">
          <div className="p-3 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-slate-500" />
              <span className="font-bold text-xs text-slate-800 uppercase tracking-wider">
                Sections ({currentSections.length})
              </span>
            </div>

            <button
              onClick={() => setIsAddSectionOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Add</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {currentSections.map((sec, index) => {
              const def = SECTION_DEFINITIONS[sec.type];
              const isSelected = sec.id === selectedSectionId;

              return (
                <div
                  key={sec.id}
                  onClick={() => setSelectedSectionId(sec.id)}
                  className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/10'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  } ${!sec.enabled ? 'opacity-50' : ''}`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="font-bold text-xs text-slate-900 truncate">
                      {def?.title || sec.type}
                    </span>

                    {/* Quick Section Actions */}
                    <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleToggleSectionEnabled(sec.id)}
                        className="p-1 text-slate-400 hover:text-slate-800 rounded"
                        title={sec.enabled ? 'Disable section' : 'Enable section'}
                      >
                        {sec.enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 text-red-500" />}
                      </button>

                      <button
                        onClick={() => handleDuplicateSection(sec)}
                        className="p-1 text-slate-400 hover:text-slate-800 rounded"
                        title="Duplicate section"
                      >
                        <Copy className="w-3 h-3" />
                      </button>

                      <button
                        onClick={() => handleDeleteSection(sec.id)}
                        className="p-1 text-slate-400 hover:text-red-600 rounded"
                        title="Delete section"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="truncate max-w-[140px]">Variant: {sec.variant}</span>

                    {/* Reorder Buttons */}
                    <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleMoveSection(index, 'up')}
                        disabled={index === 0}
                        className="p-0.5 hover:text-slate-800 disabled:opacity-20 cursor-pointer"
                        title="Move Up"
                      >
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleMoveSection(index, 'down')}
                        disabled={index === currentSections.length - 1}
                        className="p-0.5 hover:text-slate-800 disabled:opacity-20 cursor-pointer"
                        title="Move Down"
                      >
                        <ChevronDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* PANE 2: CENTRE PREVIEW IFRAME */}
        <main className="flex-1 flex flex-col bg-slate-200/80 overflow-hidden">
          {/* Preview Toolbar */}
          <div className="h-11 bg-slate-900 text-white px-4 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-300">Live Draft Preview</span>
              <a
                href={`http://localhost:3000/${page?.slug || ''}?preview=true&token=${previewToken}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-blue-400 hover:underline flex items-center gap-1"
              >
                <span>http://localhost:3000/{page?.slug || ''}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {/* Device Width Toggles */}
            <div className="flex items-center gap-1 bg-slate-800 p-0.5 rounded-md">
              <button
                onClick={() => setPreviewDevice('mobile')}
                className={`p-1.5 rounded cursor-pointer ${
                  previewDevice === 'mobile' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Mobile (360px)"
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setPreviewDevice('tablet')}
                className={`p-1.5 rounded cursor-pointer ${
                  previewDevice === 'tablet' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Tablet (768px)"
              >
                <Tablet className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setPreviewDevice('desktop')}
                className={`p-1.5 rounded cursor-pointer ${
                  previewDevice === 'desktop' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Desktop (1280px)"
              >
                <Laptop className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setPreviewDevice('wide')}
                className={`p-1.5 rounded cursor-pointer ${
                  previewDevice === 'wide' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Full Responsive Width"
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={reloadPreview}
              className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
              title="Refresh Iframe"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Iframe Viewport Container */}
          <div className="flex-1 overflow-auto p-4 flex items-center justify-center">
            <div
              className="bg-white shadow-2xl transition-all h-full rounded border border-slate-300 overflow-hidden flex flex-col"
              style={{ width: deviceWidthMap[previewDevice] }}
            >
              {page && previewToken ? (
                <iframe
                  id="page-builder-preview-iframe"
                  src={`http://localhost:3000/${page.slug || ''}?preview=true&token=${previewToken}`}
                  className="w-full h-full border-none"
                  title="CITC Live Preview"
                />
              ) : (
                <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                  Loading Preview Frame...
                </div>
              )}
            </div>
          </div>
        </main>

        {/* PANE 3: RIGHT SIDEBAR (SECTION INSPECTOR) - 340px */}
        <aside className="w-84 bg-white border-l border-slate-200 flex flex-col shrink-0">
          {selectedSection ? (
            <div className="flex flex-col h-full">
              {/* Inspector Header */}
              <div className="p-3 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-xs text-slate-900 leading-tight">
                    {SECTION_DEFINITIONS[selectedSection.type]?.title || selectedSection.type}
                  </h3>
                  <span className="text-[10px] text-slate-400 font-mono">
                    ID: {selectedSection.id}
                  </span>
                </div>

                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-xs">
                  <button
                    onClick={() => setActiveInspectorTab('content')}
                    className={`px-2 py-1 rounded font-semibold transition-colors cursor-pointer ${
                      activeInspectorTab === 'content'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Content
                  </button>
                  <button
                    onClick={() => setActiveInspectorTab('design')}
                    className={`px-2 py-1 rounded font-semibold transition-colors cursor-pointer ${
                      activeInspectorTab === 'design'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Design
                  </button>
                  <button
                    onClick={() => setActiveInspectorTab('advanced')}
                    className={`px-2 py-1 rounded font-semibold transition-colors cursor-pointer ${
                      activeInspectorTab === 'advanced'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Advanced
                  </button>
                </div>
              </div>

              {/* Inspector Tab Content */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* 1. CONTENT TAB */}
                {activeInspectorTab === 'content' && (
                  <div className="space-y-4">
                    {SECTION_DEFINITIONS[selectedSection.type]?.fields.map((f) => {
                      const rawVal = (selectedSection.content as Record<string, unknown>)[f.name];
                      const val = typeof rawVal === 'string' ? rawVal : '';

                      if (f.widget === 'textarea') {
                        return (
                          <div key={f.name}>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              {f.label}
                            </label>
                            <textarea
                              rows={3}
                              value={val || ''}
                              onChange={(e) =>
                                updateSelectedSection((s) => ({
                                  ...s,
                                  content: { ...s.content, [f.name]: e.target.value },
                                }))
                              }
                              className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </div>
                        );
                      }

                      if (f.widget === 'select') {
                        return (
                          <div key={f.name}>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              {f.label}
                            </label>
                            <select
                              value={val || ''}
                              onChange={(e) =>
                                updateSelectedSection((s) => ({
                                  ...s,
                                  content: { ...s.content, [f.name]: e.target.value },
                                }))
                              }
                              className="w-full p-2 text-xs bg-white border border-slate-300 rounded-md text-slate-800"
                            >
                              {f.options?.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      }

                      if (f.widget === 'toggle') {
                        return (
                          <div key={f.name} className="flex items-center gap-2 pt-1">
                            <input
                              type="checkbox"
                              id={f.name}
                              checked={typeof rawVal === 'boolean' ? rawVal : true}
                              onChange={(e) =>
                                updateSelectedSection((s) => ({
                                  ...s,
                                  content: { ...s.content, [f.name]: e.target.checked },
                                }))
                              }
                              className="rounded border-slate-300 text-blue-600"
                            />
                            <label htmlFor={f.name} className="text-xs font-semibold text-slate-700 cursor-pointer">
                              {f.label}
                            </label>
                          </div>
                        );
                      }

                      // Default text/media input
                      return (
                        <div key={f.name}>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            {f.label}
                          </label>
                          <input
                            type="text"
                            value={val || ''}
                            onChange={(e) =>
                              updateSelectedSection((s) => ({
                                ...s,
                                content: { ...s.content, [f.name]: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 2. DESIGN TAB */}
                {activeInspectorTab === 'design' && (
                  <div className="space-y-4">
                    {/* Variant Switcher */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Layout Variant
                      </label>
                      <select
                        value={selectedSection.variant}
                        onChange={(e) =>
                          updateSelectedSection((s) => ({
                            ...s,
                            variant: e.target.value,
                          }))
                        }
                        className="w-full p-2 text-xs bg-white border border-slate-300 rounded-md text-slate-800"
                      >
                        {SECTION_DEFINITIONS[selectedSection.type]?.variants.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Background Type */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Background Style
                      </label>
                      <select
                        value={selectedSection.settings?.background?.type || 'none'}
                        onChange={(e) =>
                          updateSelectedSection((s) => ({
                            ...s,
                            settings: {
                              ...s.settings,
                              background: {
                                ...s.settings?.background,
                                type: e.target.value as 'none' | 'color' | 'gradient' | 'image' | 'video',
                              },
                            },
                          }))
                        }
                        className="w-full p-2 text-xs bg-white border border-slate-300 rounded-md text-slate-800"
                      >
                        <option value="none">None (Default Background)</option>
                        <option value="gradient">Brand Gradient</option>
                        <option value="image">Background Image</option>
                      </select>
                    </div>

                    {selectedSection.settings?.background?.type === 'image' && (
                      <div className="pt-1">
                        <MediaField
                          label="Background Image Asset"
                          value={selectedSection.settings?.background?.imageUrl || null}
                          onChange={(id) =>
                            updateSelectedSection((s) => ({
                              ...s,
                              settings: {
                                ...s.settings,
                                background: {
                                  ...s.settings?.background,
                                  type: 'image',
                                  imageUrl: id || undefined,
                                },
                              },
                            }))
                          }
                          accept="image"
                          aspectHint="16:9"
                        />
                      </div>
                    )}

                    {/* Padding Top & Bottom */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Padding Top
                        </label>
                        <select
                          value={selectedSection.settings?.paddingTop || 'md'}
                          onChange={(e) =>
                            updateSelectedSection((s) => ({
                              ...s,
                              settings: { ...s.settings, paddingTop: e.target.value as 'none' | 'sm' | 'md' | 'lg' | 'xl' },
                            }))
                          }
                          className="w-full p-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-800"
                        >
                          <option value="none">None (0px)</option>
                          <option value="sm">Small (py-6)</option>
                          <option value="md">Standard (py-16)</option>
                          <option value="lg">Large (py-24)</option>
                          <option value="xl">Hero (py-32)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Padding Bottom
                        </label>
                        <select
                          value={selectedSection.settings?.paddingBottom || 'md'}
                          onChange={(e) =>
                            updateSelectedSection((s) => ({
                              ...s,
                              settings: { ...s.settings, paddingBottom: e.target.value as 'none' | 'sm' | 'md' | 'lg' | 'xl' },
                            }))
                          }
                          className="w-full p-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-800"
                        >
                          <option value="none">None (0px)</option>
                          <option value="sm">Small (py-6)</option>
                          <option value="md">Standard (py-16)</option>
                          <option value="lg">Large (py-24)</option>
                          <option value="xl">Hero (py-32)</option>
                        </select>
                      </div>
                    </div>

                    {/* Container Width */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Container Width
                      </label>
                      <select
                        value={selectedSection.settings?.width || 'container'}
                        onChange={(e) =>
                          updateSelectedSection((s) => ({
                            ...s,
                            settings: { ...s.settings, width: e.target.value as 'container' | 'wide' | 'full' },
                          }))
                        }
                        className="w-full p-2 text-xs bg-white border border-slate-300 rounded-md text-slate-800"
                      >
                        <option value="container">Standard Container (1280px)</option>
                        <option value="wide">Wide Container (1536px)</option>
                        <option value="full">Full Edge-to-Edge Width</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* 3. ADVANCED TAB */}
                {activeInspectorTab === 'advanced' && (
                  <div className="space-y-4">
                    {/* Anchor ID */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        HTML Anchor ID (for in-page jumps)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. services-section"
                        value={selectedSection.settings?.anchorId || ''}
                        onChange={(e) =>
                          updateSelectedSection((s) => ({
                            ...s,
                            settings: { ...s.settings, anchorId: e.target.value },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-800"
                      />
                    </div>

                    {/* Responsive Visibility Toggles */}
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <span className="block text-xs font-semibold text-slate-700">
                        Responsive Device Visibility
                      </span>

                      <div className="flex flex-col gap-2">
                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedSection.settings?.visibility?.mobile ?? true}
                            onChange={(e) =>
                              updateSelectedSection((s) => ({
                                ...s,
                                settings: {
                                  ...s.settings,
                                  visibility: {
                                    mobile: e.target.checked,
                                    tablet: s.settings?.visibility?.tablet ?? true,
                                    desktop: s.settings?.visibility?.desktop ?? true,
                                  },
                                },
                              }))
                            }
                            className="rounded border-slate-300 text-blue-600"
                          />
                          <span>Visible on Mobile Devices (&lt; 640px)</span>
                        </label>

                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedSection.settings?.visibility?.tablet ?? true}
                            onChange={(e) =>
                              updateSelectedSection((s) => ({
                                ...s,
                                settings: {
                                  ...s.settings,
                                  visibility: {
                                    mobile: s.settings?.visibility?.mobile ?? true,
                                    tablet: e.target.checked,
                                    desktop: s.settings?.visibility?.desktop ?? true,
                                  },
                                },
                              }))
                            }
                            className="rounded border-slate-300 text-blue-600"
                          />
                          <span>Visible on Tablets (640px – 1024px)</span>
                        </label>

                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedSection.settings?.visibility?.desktop ?? true}
                            onChange={(e) =>
                              updateSelectedSection((s) => ({
                                ...s,
                                settings: {
                                  ...s.settings,
                                  visibility: {
                                    mobile: s.settings?.visibility?.mobile ?? true,
                                    tablet: s.settings?.visibility?.tablet ?? true,
                                    desktop: e.target.checked,
                                  },
                                },
                              }))
                            }
                            className="rounded border-slate-300 text-blue-600"
                          />
                          <span>Visible on Desktop Screens (&gt; 1024px)</span>
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center p-6 text-center text-xs text-slate-400">
              Select a section on the left to edit its parameters.
            </div>
          )}
        </aside>
      </div>

      {/* MODAL 1: ADD SECTION GALLERY */}
      {isAddSectionOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900">Add New Section</h3>
                <p className="text-xs text-slate-500">
                  Select a section component to insert into your page layout.
                </p>
              </div>
              <button
                onClick={() => setIsAddSectionOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-800 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Category Filter Pills & Search */}
            <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 overflow-x-auto">
                {['all', 'heroes', 'content', 'collections', 'social-proof', 'cta', 'forms', 'utility'].map(
                  (cat) => (
                    <button
                      key={cat}
                      onClick={() => setSectionFilterCategory(cat)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold capitalize cursor-pointer ${
                        sectionFilterCategory === cat
                          ? 'bg-blue-600 text-white'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ),
                )}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Search sections..."
                  value={sectionSearchQuery}
                  onChange={(e) => setSectionSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1 text-xs bg-white border border-slate-300 rounded-md text-slate-800 w-48"
                />
              </div>
            </div>

            {/* Gallery Grid */}
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {Object.values(SECTION_DEFINITIONS)
                .filter(
                  (def) =>
                    (sectionFilterCategory === 'all' || def.category === sectionFilterCategory) &&
                    (def.title.toLowerCase().includes(sectionSearchQuery.toLowerCase()) ||
                      def.description.toLowerCase().includes(sectionSearchQuery.toLowerCase())),
                )
                .map((def) => (
                  <div
                    key={def.type}
                    onClick={() => handleAddSectionType(def.type)}
                    className="p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:shadow-md transition-all cursor-pointer bg-white flex flex-col justify-between group"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full inline-block mb-2">
                        {def.category}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                        {def.title}
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {def.description}
                      </p>
                    </div>

                    <div className="pt-4 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-100 mt-3">
                      <span>{def.variants.length} layout variants</span>
                      <span className="font-semibold text-blue-600 group-hover:translate-x-0.5 transition-transform">
                        + Insert
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: REVISIONS DRAWER */}
      {isRevisionsOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-900">Revision History</h3>
                <p className="text-xs text-slate-500">Historical snapshots created at each publish action.</p>
              </div>
              <button onClick={() => setIsRevisionsOpen(false)} className="p-1 text-slate-400 hover:text-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3">
              {page?.revisions && page.revisions.length > 0 ? (
                page.revisions.map((rev) => (
                  <div key={rev.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">
                        {new Date(rev.createdAt).toLocaleString()}
                      </span>
                      <button
                        onClick={() => handleRestoreRevision(rev.id)}
                        className="px-2.5 py-1 text-[11px] font-bold text-blue-700 bg-white border border-blue-200 rounded hover:bg-blue-50 cursor-pointer"
                      >
                        Restore
                      </button>
                    </div>
                    {rev.note && <p className="text-xs text-slate-500">{rev.note}</p>}
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 py-8 text-center">No past revisions recorded yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: SCHEDULE PUBLISH */}
      {isScheduleOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center gap-2 text-purple-600">
              <Calendar className="w-5 h-5" />
              <h3 className="font-bold text-base text-slate-900">Schedule Publishing</h3>
            </div>
            <p className="text-xs text-slate-500">
              Select date and time for automated publication. The background worker publishes automatically when scheduled.
            </p>

            <form onSubmit={handleSchedule} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Date & Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={scheduleDateTime}
                  onChange={(e) => setScheduleDateTime(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsScheduleOpen(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-lg cursor-pointer"
                >
                  Confirm Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

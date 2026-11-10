'use client';
// apps/admin/src/app/(dashboard)/themes/page.tsx

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest, ApiError } from '@/lib/api';
import {
  ThemeTokens,
  ALL_THEME_PRESETS,
  ALLOWED_GOOGLE_FONTS,
  checkContrast,
  generatePalettesFromPrimary,
} from '@citc/theme';
import {
  Palette,
  Check,
  Copy,
  Download,
  Upload,
  Plus,
  Trash2,
  ExternalLink,
  Laptop,
  Tablet,
  Smartphone,
  Sun,
  Moon,
  Sparkles,
  AlertTriangle,
  RefreshCw,
  Save,
  ArrowLeft,
} from 'lucide-react';

interface ThemeRecord {
  id: string;
  name: string;
  description?: string;
  isPreset: boolean;
  presetKey?: string;
  tokens: ThemeTokens;
  customCss?: string;
  isActive?: boolean;
}

export default function ThemesPage() {
  const { activeSite } = useAuth();
  const siteId = activeSite?.siteId;

  const [themes, setThemes] = useState<ThemeRecord[]>([]);
  const [activeThemeId, setActiveThemeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingTheme, setEditingTheme] = useState<ThemeRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Editor states
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [editMode, setEditMode] = useState<'light' | 'dark'>('light');
  const [colorPickerPrimary, setColorPickerPrimary] = useState('#2563eb');

  const fetchThemes = async () => {
    if (!siteId) return;
    setLoading(true);
    try {
      const res = await apiRequest<ThemeRecord[] | { themes: ThemeRecord[]; activeThemeId?: string | null }>(
        '/admin/themes',
        { siteId },
      );
      const themeList: ThemeRecord[] = Array.isArray(res)
        ? res
        : (res && typeof res === 'object' && 'themes' in res && Array.isArray((res as any).themes))
        ? (res as any).themes
        : [];

      setThemes(themeList);

      const active = themeList.find((t) => t.isActive);
      if (active) {
        setActiveThemeId(active.id);
      } else if (res && !Array.isArray(res) && (res as any).activeThemeId) {
        setActiveThemeId((res as any).activeThemeId);
      }
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to load themes';
      setError(msg);
      setThemes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchThemes();
  }, [siteId]);

  const handleActivate = async (themeId: string) => {
    if (!siteId) return;
    try {
      await apiRequest(`/admin/themes/${themeId}/activate`, {
        method: 'POST',
        siteId,
      });
      setActiveThemeId(themeId);
      setSuccess('Theme activated and live site revalidated.');
      setTimeout(() => setSuccess(null), 3000);
      fetchThemes();
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to activate theme';
      setError(msg);
    }
  };

  const handleDuplicate = async (theme: ThemeRecord) => {
    if (!siteId) return;
    try {
      const newTheme = await apiRequest<ThemeRecord>('/admin/themes', {
        method: 'POST',
        siteId,
        body: {
          name: `${theme.name} (Copy)`,
          description: `Customized version of ${theme.name}`,
          tokens: theme.tokens,
          customCss: theme.customCss || '',
        },
      });
      setSuccess(`Created copy: ${newTheme.name}`);
      setTimeout(() => setSuccess(null), 3000);
      fetchThemes();
      setEditingTheme(newTheme);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to duplicate theme';
      setError(msg);
    }
  };

  const handleDelete = async (themeId: string) => {
    if (!siteId || !confirm('Are you sure you want to delete this custom theme?')) return;
    try {
      await apiRequest(`/admin/themes/${themeId}`, {
        method: 'DELETE',
        siteId,
      });
      setSuccess('Theme deleted.');
      setTimeout(() => setSuccess(null), 3000);
      fetchThemes();
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to delete theme';
      setError(msg);
    }
  };

  const handleExportJson = (theme: ThemeRecord) => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(theme, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${theme.name.toLowerCase().replace(/\s+/g, '-')}-theme.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!siteId || !e.target.files?.[0]) return;
    const file = e.target.files[0];
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await apiRequest<ThemeRecord>('/admin/themes/import', {
        method: 'POST',
        siteId,
        body: parsed,
      });
      setSuccess(`Imported theme: ${res.name}`);
      setTimeout(() => setSuccess(null), 3000);
      fetchThemes();
    } catch {
      setError('Invalid theme JSON file.');
    }
    e.target.value = '';
  };

  const handleSaveEditor = async () => {
    if (!siteId || !editingTheme) return;
    setSaving(true);
    try {
      if (editingTheme.isPreset) {
        // Presets cannot be directly overwritten: save as custom theme
        const newTheme = await apiRequest<ThemeRecord>('/admin/themes', {
          method: 'POST',
          siteId,
          body: {
            name: `${editingTheme.name} (Custom)`,
            tokens: editingTheme.tokens,
            customCss: editingTheme.customCss,
          },
        });
        setEditingTheme(newTheme);
        setSuccess('Saved as new custom site theme!');
      } else {
        await apiRequest(`/admin/themes/${editingTheme.id}`, {
          method: 'PUT',
          siteId,
          body: {
            name: editingTheme.name,
            tokens: editingTheme.tokens,
            customCss: editingTheme.customCss,
          },
        });
        setSuccess('Theme saved successfully!');
      }
      setTimeout(() => setSuccess(null), 3000);
      fetchThemes();
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to save theme';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleGeneratePalette = () => {
    if (!editingTheme) return;
    const palettes = generatePalettesFromPrimary(colorPickerPrimary);
    setEditingTheme({
      ...editingTheme,
      tokens: {
        ...editingTheme.tokens,
        colors: {
          light: palettes.light,
          dark: palettes.dark,
        },
      },
    });
    setSuccess('Generated balanced harmonic light and dark palettes from primary color.');
    setTimeout(() => setSuccess(null), 3000);
  };

  // Contrast calculations for active editor palette
  const activeTokens = editingTheme?.tokens;
  const currentPalette = activeTokens?.colors?.[editMode];

  const contrastBgText = currentPalette
    ? checkContrast(currentPalette.foreground, currentPalette.background)
    : null;
  const contrastSurfaceText = currentPalette
    ? checkContrast(currentPalette.foreground, currentPalette.surface)
    : null;
  const contrastPrimary = currentPalette
    ? checkContrast(currentPalette.primaryForeground, currentPalette.primary)
    : null;

  return (
    <div className="space-y-6">
      {/* Top Banner / Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Palette className="w-6 h-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Theme Engine & Styling</h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Manage global design tokens, customize typography, colors, shadows, and audit WCAG 2.1 contrast.
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2.5">
          {editingTheme ? (
            <button
              onClick={() => setEditingTheme(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Gallery</span>
            </button>
          ) : (
            <>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-sm cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Import JSON</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={handleImportJson}
                />
              </label>

              <button
                onClick={() => {
                  const basePreset = ALL_THEME_PRESETS[0];
                  if (!basePreset) return;
                  setEditingTheme({
                    id: 'new',
                    name: 'Custom Brand Theme',
                    isPreset: false,
                    tokens: basePreset.tokens,
                    customCss: '',
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-sm cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Theme</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 font-bold">
            ✕
          </button>
        </div>
      )}
      {success && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess(null)} className="text-emerald-500 hover:text-emerald-700 font-bold">
            ✕
          </button>
        </div>
      )}

      {/* VIEW 1: THEME GALLERY */}
      {!editingTheme && (
        loading ? (
          <div className="py-16 text-center text-xs text-slate-400">Loading themes...</div>
        ) : (
        <div className="space-y-8">
          {/* Active Theme Highlight Banner */}
          {activeThemeId && (
            <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                  ✓
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                    Live Active Theme
                  </div>
                  <div className="text-base font-bold text-slate-900">
                    {(themes || []).find((t) => t.id === activeThemeId)?.name || 'Default Sapphire'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href="http://localhost:3000"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors shadow-sm"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>View Public Site</span>
                </a>
              </div>
            </div>
          )}

          {/* Grid of Themes */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(themes || []).map((theme) => {
              const isActive = theme.id === activeThemeId;
              const lightColors = theme.tokens?.colors?.light;

              return (
                <div
                  key={theme.id}
                  className={`bg-white rounded-xl border transition-all flex flex-col overflow-hidden shadow-sm hover:shadow-md ${
                    isActive ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200'
                  }`}
                >
                  {/* Theme Header & Badges */}
                  <div className="p-5 border-b border-slate-100 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900 text-base">{theme.name}</h3>
                        {isActive && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700 uppercase tracking-wider">
                            Active
                          </span>
                        )}
                        {theme.isPreset && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
                            Preset
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {theme.description || 'Pre-configured design system preset.'}
                      </p>
                    </div>
                  </div>

                  {/* Swatches Preview Bar */}
                  <div className="px-5 py-4 bg-slate-50 flex items-center justify-between border-b border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <div
                        className="w-6 h-6 rounded-full border border-black/10 shadow-sm"
                        style={{ backgroundColor: lightColors?.primary || '#2563eb' }}
                        title="Primary Color"
                      />
                      <div
                        className="w-6 h-6 rounded-full border border-black/10 shadow-sm"
                        style={{ backgroundColor: lightColors?.secondary || '#475569' }}
                        title="Secondary Color"
                      />
                      <div
                        className="w-6 h-6 rounded-full border border-black/10 shadow-sm"
                        style={{ backgroundColor: lightColors?.accent || '#f59e0b' }}
                        title="Accent Color"
                      />
                      <div
                        className="w-6 h-6 rounded-full border border-black/10 shadow-sm"
                        style={{ backgroundColor: lightColors?.background || '#ffffff' }}
                        title="Background"
                      />
                      <div
                        className="w-6 h-6 rounded-full border border-black/10 shadow-sm"
                        style={{ backgroundColor: lightColors?.surface || '#f8fafc' }}
                        title="Surface"
                      />
                    </div>

                    <div className="text-[11px] font-mono text-slate-500">
                      {theme.tokens?.typography?.headingFont?.family || 'Inter'}
                    </div>
                  </div>

                  {/* Theme Metadata Info */}
                  <div className="p-5 flex-1 space-y-2 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Typography:</span>
                      <span className="font-medium text-slate-800">
                        {theme.tokens?.typography?.headingFont?.family} / {theme.tokens?.typography?.bodyFont?.family}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Card Radius:</span>
                      <span className="font-medium text-slate-800">{theme.tokens?.radius?.md || '8px'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Buttons:</span>
                      <span className="font-medium text-slate-800 uppercase text-[10px]">
                        {theme.tokens?.buttons?.style || 'solid'}
                      </span>
                    </div>
                  </div>

                  {/* Theme Action Footer */}
                  <div className="p-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {!isActive ? (
                        <button
                          onClick={() => handleActivate(theme.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors cursor-pointer"
                        >
                          Activate
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 px-2 py-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>In Use</span>
                        </span>
                      )}

                      <button
                        onClick={() => setEditingTheme(theme)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
                      >
                        Customize
                      </button>
                    </div>

                    <div className="flex items-center gap-1 text-slate-500">
                      <button
                        onClick={() => handleDuplicate(theme)}
                        className="p-1.5 hover:text-slate-900 hover:bg-slate-200/60 rounded cursor-pointer"
                        title="Duplicate Theme"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleExportJson(theme)}
                        className="p-1.5 hover:text-slate-900 hover:bg-slate-200/60 rounded cursor-pointer"
                        title="Export JSON"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>

                      {!theme.isPreset && !isActive && (
                        <button
                          onClick={() => handleDelete(theme.id)}
                          className="p-1.5 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                          title="Delete Custom Theme"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        )
      )}

      {/* VIEW 2: SPLIT-SCREEN THEME CUSTOMIZER & LIVE PREVIEW */}
      {editingTheme && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Controls Form (5 Cols) */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6 max-h-[85vh] overflow-y-auto">
            {/* Header info */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <input
                  type="text"
                  value={editingTheme.name}
                  onChange={(e) => setEditingTheme({ ...editingTheme, name: e.target.value })}
                  className="font-bold text-lg text-slate-900 border-b border-transparent hover:border-slate-300 focus:border-blue-500 focus:outline-none px-1"
                />
                <p className="text-xs text-slate-400 px-1 mt-0.5">
                  {editingTheme.isPreset ? 'Global Preset (will save as custom copy)' : 'Custom Site Theme'}
                </p>
              </div>

              <button
                onClick={handleSaveEditor}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Theme'}</span>
              </button>
            </div>

            {/* Light / Dark Mode Controls Switcher */}
            <div className="flex items-center justify-between p-1 bg-slate-100 rounded-lg">
              <button
                onClick={() => setEditMode('light')}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  editMode === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>Light Palette</span>
              </button>
              <button
                onClick={() => setEditMode('dark')}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  editMode === 'dark'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-blue-400" />
                <span>Dark Palette</span>
              </button>
            </div>

            {/* Quick Generator from Primary */}
            <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-blue-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>Harmonic Palette Generator</span>
                </span>
                <input
                  type="color"
                  value={colorPickerPrimary}
                  onChange={(e) => setColorPickerPrimary(e.target.value)}
                  className="w-7 h-7 rounded border-none cursor-pointer"
                />
              </div>
              <p className="text-[11px] text-blue-700 leading-snug">
                Pick a primary brand color to calculate harmonious tints, surfaces, and contrast pairs.
              </p>
              <button
                onClick={handleGeneratePalette}
                className="w-full py-1.5 text-xs font-semibold text-blue-700 bg-white border border-blue-200 hover:bg-blue-100/50 rounded-md transition-colors cursor-pointer"
              >
                Generate Light & Dark Palettes
              </button>
            </div>

            {/* WCAG 2.1 Contrast Badges */}
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="text-xs font-semibold text-slate-800 flex items-center justify-between">
                <span>WCAG 2.1 Contrast Audit ({editMode})</span>
                <span className="text-[10px] text-slate-500">Target: AA ≥ 4.5:1</span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                {/* Background vs Foreground Text */}
                <div className="p-2 rounded bg-white border border-slate-200">
                  <div className="text-[10px] text-slate-500 truncate">Bg / Text</div>
                  <div className="text-xs font-bold text-slate-800 mt-0.5">
                    {contrastBgText?.ratio}:1
                  </div>
                  <span
                    className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold ${
                      contrastBgText?.aaNormal
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {contrastBgText?.aaNormal ? 'AA Pass' : 'Fail'}
                  </span>
                </div>

                {/* Surface vs Foreground Text */}
                <div className="p-2 rounded bg-white border border-slate-200">
                  <div className="text-[10px] text-slate-500 truncate">Surface / Text</div>
                  <div className="text-xs font-bold text-slate-800 mt-0.5">
                    {contrastSurfaceText?.ratio}:1
                  </div>
                  <span
                    className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold ${
                      contrastSurfaceText?.aaNormal
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {contrastSurfaceText?.aaNormal ? 'AA Pass' : 'Fail'}
                  </span>
                </div>

                {/* Primary vs Primary Foreground */}
                <div className="p-2 rounded bg-white border border-slate-200">
                  <div className="text-[10px] text-slate-500 truncate">Btn / Contrast</div>
                  <div className="text-xs font-bold text-slate-800 mt-0.5">
                    {contrastPrimary?.ratio}:1
                  </div>
                  <span
                    className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold ${
                      contrastPrimary?.aaNormal
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {contrastPrimary?.aaNormal ? 'AA Pass' : 'Fail'}
                  </span>
                </div>
              </div>
            </div>

            {/* Colors Form */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {editMode === 'light' ? 'Light Mode Colors' : 'Dark Mode Colors'}
              </h4>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {currentPalette &&
                  [
                    { key: 'primary', label: 'Primary' },
                    { key: 'primaryForeground', label: 'Primary Contrast' },
                    { key: 'secondary', label: 'Secondary' },
                    { key: 'accent', label: 'Accent' },
                    { key: 'background', label: 'Background' },
                    { key: 'surface', label: 'Surface' },
                    { key: 'foreground', label: 'Text' },
                    { key: 'mutedForeground', label: 'Muted Text' },
                    { key: 'border', label: 'Border' },
                  ].map(({ key, label }) => {
                    const val = (currentPalette as Record<string, string>)[key] || '#000000';
                    return (
                      <div key={key} className="space-y-1">
                        <label className="text-[11px] font-medium text-slate-600">{label}</label>
                        <div className="flex items-center gap-2 border border-slate-200 rounded-md p-1 bg-white">
                          <input
                            type="color"
                            value={val.startsWith('#') ? val : '#000000'}
                            onChange={(e) => {
                              const newColors = {
                                ...editingTheme.tokens.colors,
                                [editMode]: {
                                  ...editingTheme.tokens.colors[editMode],
                                  [key]: e.target.value,
                                },
                              };
                              setEditingTheme({
                                ...editingTheme,
                                tokens: { ...editingTheme.tokens, colors: newColors },
                              });
                            }}
                            className="w-6 h-6 rounded border-none cursor-pointer"
                          />
                          <input
                            type="text"
                            value={val}
                            onChange={(e) => {
                              const newColors = {
                                ...editingTheme.tokens.colors,
                                [editMode]: {
                                  ...editingTheme.tokens.colors[editMode],
                                  [key]: e.target.value,
                                },
                              };
                              setEditingTheme({
                                ...editingTheme,
                                tokens: { ...editingTheme.tokens, colors: newColors },
                              });
                            }}
                            className="w-full text-xs font-mono text-slate-800 focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Typography Section */}
            <div className="space-y-3 pt-3 border-t border-slate-200">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Typography
              </h4>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Heading Font
                  </label>
                  <select
                    value={editingTheme.tokens.typography?.headingFont?.family || 'Inter'}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        tokens: {
                          ...editingTheme.tokens,
                          typography: {
                            ...editingTheme.tokens.typography,
                            headingFont: {
                              family: e.target.value,
                              weights: [600, 700],
                              source: 'google',
                            },
                          },
                        },
                      })
                    }
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none"
                  >
                    {ALLOWED_GOOGLE_FONTS.map((font) => (
                      <option key={font.family} value={font.family}>
                        {font.family} ({font.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Body Font
                  </label>
                  <select
                    value={editingTheme.tokens.typography?.bodyFont?.family || 'Inter'}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        tokens: {
                          ...editingTheme.tokens,
                          typography: {
                            ...editingTheme.tokens.typography,
                            bodyFont: {
                              family: e.target.value,
                              weights: [400, 500],
                              source: 'google',
                            },
                          },
                        },
                      })
                    }
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none"
                  >
                    {ALLOWED_GOOGLE_FONTS.map((font) => (
                      <option key={font.family} value={font.family}>
                        {font.family} ({font.category})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Radius & Shapes */}
            <div className="space-y-3 pt-3 border-t border-slate-200">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Radius & Shapes
              </h4>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Corner Radius
                  </label>
                  <select
                    value={editingTheme.tokens.radius?.md || '8px'}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        tokens: {
                          ...editingTheme.tokens,
                          radius: {
                            ...editingTheme.tokens.radius,
                            sm: '4px',
                            md: e.target.value,
                            lg: '12px',
                            xl: '16px',
                            full: '9999px',
                          },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-800"
                  >
                    <option value="0px">Sharp (0px)</option>
                    <option value="4px">Subtle (4px)</option>
                    <option value="8px">Standard (8px)</option>
                    <option value="12px">Rounded (12px)</option>
                    <option value="16px">Soft (16px)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Button Shape
                  </label>
                  <select
                    value={editingTheme.tokens.buttons?.shape || 'rounded'}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        tokens: {
                          ...editingTheme.tokens,
                          buttons: {
                            ...editingTheme.tokens.buttons,
                            shape: e.target.value as 'square' | 'rounded' | 'pill',
                          },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-800"
                  >
                    <option value="square">Square</option>
                    <option value="rounded">Rounded</option>
                    <option value="pill">Pill</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Custom CSS */}
            <div className="space-y-2 pt-3 border-t border-slate-200">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Custom CSS Override
              </h4>
              <textarea
                rows={3}
                value={editingTheme.customCss || ''}
                onChange={(e) => setEditingTheme({ ...editingTheme, customCss: e.target.value })}
                placeholder="/* Custom CSS variables or styling overrides */"
                className="w-full p-2.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md text-slate-800 focus:outline-none"
              />
            </div>
          </div>

          {/* RIGHT COLUMN: Live Site Preview Iframe (7 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[85vh]">
            {/* Preview Toolbar */}
            <div className="px-4 py-2.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-300">Live Preview:</span>
                <span className="text-xs font-mono text-slate-400">http://localhost:3000</span>
              </div>

              {/* Viewport Toggles */}
              <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-md">
                <button
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1 rounded cursor-pointer ${
                    previewDevice === 'desktop' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Desktop (100%)"
                >
                  <Laptop className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setPreviewDevice('tablet')}
                  className={`p-1 rounded cursor-pointer ${
                    previewDevice === 'tablet' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Tablet (768px)"
                >
                  <Tablet className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1 rounded cursor-pointer ${
                    previewDevice === 'mobile' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Mobile (375px)"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Reload preview iframe */}
              <button
                onClick={() => {
                  const iframe = document.getElementById('theme-preview-iframe') as HTMLIFrameElement;
                  if (iframe) iframe.src = iframe.src;
                }}
                className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors cursor-pointer"
                title="Reload Frame"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Iframe Container with Responsive Constraints */}
            <div className="flex-1 bg-slate-100 p-4 flex items-center justify-center overflow-auto">
              <div
                className="bg-white shadow-xl transition-all h-full rounded border border-slate-300 overflow-hidden flex flex-col"
                style={{
                  width:
                    previewDevice === 'mobile'
                      ? '375px'
                      : previewDevice === 'tablet'
                      ? '768px'
                      : '100%',
                }}
              >
                <iframe
                  id="theme-preview-iframe"
                  src="http://localhost:3000"
                  className="w-full h-full border-none"
                  title="CITC Public Website Preview"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

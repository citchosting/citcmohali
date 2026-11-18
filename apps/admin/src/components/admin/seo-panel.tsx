'use client';
// apps/admin/src/components/admin/seo-panel.tsx
import React, { useState } from 'react';
import { SeoSchema } from '@citc/shared';
import { MediaField } from '@/components/media/MediaField';
import {
  Globe,
  Share2,
  AlertCircle,
  CheckCircle2,
  Code2,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface SeoPanelProps {
  value: Partial<SeoSchema>;
  onChange: (value: Partial<SeoSchema>) => void;
  defaultTitle?: string;
  defaultDescription?: string;
  slug?: string;
  siteUrl?: string;
}

export function SeoPanel({
  value,
  onChange,
  defaultTitle = 'Page Title',
  defaultDescription = 'Detailed overview of enterprise technology services and solutions.',
  slug = 'page-slug',
  siteUrl = 'https://citc.in',
}: SeoPanelProps) {
  const [activeTab, setActiveTab] = useState<'meta' | 'social' | 'schema' | 'geo'>('meta');
  const [jsonLdError, setJsonLdError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const metaTitle = value.metaTitle ?? '';
  const metaDescription = value.metaDescription ?? '';
  const focusKeyword = value.focusKeyword ?? '';
  const canonical = value.canonical ?? '';
  const noindex = value.noindex ?? false;
  const nofollow = value.nofollow ?? false;
  const twitterCard = value.twitterCard ?? 'summary_large_image';
  const customJsonLd = value.customJsonLd ?? '';
  const summary = value.summary ?? '';

  const effectiveTitle = metaTitle || `${defaultTitle} | CITC – The Hub of IT`;
  const effectiveDescription = metaDescription || defaultDescription;
  const effectiveUrl = canonical || `${siteUrl}/${slug.replace(/^\//, '')}`;

  const updateField = (field: keyof SeoSchema, val: unknown) => {
    onChange({
      ...value,
      [field]: val,
    });
  };

  const handleJsonLdChange = (val: string) => {
    updateField('customJsonLd', val);
    if (!val.trim()) {
      setJsonLdError(null);
      return;
    }
    try {
      JSON.parse(val);
      setJsonLdError(null);
    } catch (err: unknown) {
      setJsonLdError((err as Error).message);
    }
  };

  // Title character length assessment (optimal: 50-60)
  const titleLen = (metaTitle || defaultTitle).length;
  const isTitleOptimal = titleLen >= 45 && titleLen <= 65;

  // Description character length assessment (optimal: 120-160)
  const descLen = (metaDescription || defaultDescription).length;
  const isDescOptimal = descLen >= 110 && descLen <= 165;

  return (
    <div className="space-y-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-blue-600" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">SEO &amp; GEO Optimization</h3>
        </div>
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('meta')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
              activeTab === 'meta'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Google SERP
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('social')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
              activeTab === 'social'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Social Preview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('geo')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
              activeTab === 'geo'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            GEO &amp; AI
          </button>
        </div>
      </div>

      {/* TAB 1: GOOGLE SERP PREVIEW & META FIELDS */}
      {activeTab === 'meta' && (
        <div className="space-y-5">
          {/* Live Google Snippet Preview Card */}
          <div className="p-4 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5 font-sans">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Google Search Result Snippet Preview
            </span>
            <div className="text-xs text-emerald-700 dark:text-emerald-400 truncate flex items-center gap-1">
              <span>{siteUrl}</span>
              <span>›</span>
              <span className="text-slate-500">{slug.replace(/^\//, '')}</span>
            </div>
            <div className="text-base font-medium text-[#1a0dab] dark:text-[#8ab4f8] hover:underline cursor-pointer truncate">
              {effectiveTitle}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
              {effectiveDescription}
            </div>
          </div>

          {/* Focus Keyword */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Focus Keyword
            </label>
            <input
              type="text"
              value={focusKeyword}
              onChange={(e) => updateField('focusKeyword', e.target.value)}
              placeholder="e.g. enterprise cloud migration"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Meta Title */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                SEO Meta Title
              </label>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                  isTitleOptimal
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                }`}
              >
                {titleLen} / 60 chars
              </span>
            </div>
            <input
              type="text"
              value={metaTitle}
              onChange={(e) => updateField('metaTitle', e.target.value)}
              placeholder={defaultTitle}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-[11px] text-slate-400">
              Leave blank to automatically use the title with site brand suffix.
            </p>
          </div>

          {/* Meta Description */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                SEO Meta Description
              </label>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                  isDescOptimal
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                }`}
              >
                {descLen} / 160 chars
              </span>
            </div>
            <textarea
              rows={3}
              value={metaDescription}
              onChange={(e) => updateField('metaDescription', e.target.value)}
              placeholder={defaultDescription}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed"
            />
            <p className="text-[11px] text-slate-400">
              High-converting summary displayed on search results and AI overviews.
            </p>
          </div>

          {/* Advanced Robots Toggles & Canonical */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <span>Indexing Directives &amp; Canonical</span>
              {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showAdvanced && (
              <div className="mt-3 p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Canonical URL Override
                  </label>
                  <input
                    type="url"
                    value={canonical}
                    onChange={(e) => updateField('canonical', e.target.value)}
                    placeholder={effectiveUrl}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="flex items-center gap-6">
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300 font-medium">
                    <input
                      type="checkbox"
                      checked={noindex}
                      onChange={(e) => updateField('noindex', e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>noindex (Hide from search engines)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300 font-medium">
                    <input
                      type="checkbox"
                      checked={nofollow}
                      onChange={(e) => updateField('nofollow', e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>nofollow (Do not follow links)</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SOCIAL SHARE PREVIEW */}
      {activeTab === 'social' && (
        <div className="space-y-5">
          <div className="max-w-md mx-auto rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-950 shadow-sm">
            <div className="aspect-16/9 bg-gradient-to-tr from-blue-700 via-indigo-700 to-slate-900 flex items-center justify-center p-6 text-white text-center">
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-widest text-blue-200">
                  CITC Enterprise Platform
                </div>
                <div className="text-lg font-bold line-clamp-2 leading-tight">
                  {effectiveTitle}
                </div>
              </div>
            </div>
            <div className="p-4 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-400">
                {new URL(siteUrl).hostname}
              </span>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                {effectiveTitle}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                {effectiveDescription}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Twitter Card Format
              </label>
              <select
                value={twitterCard}
                onChange={(e) => updateField('twitterCard', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                <option value="summary_large_image">Summary with Large Image (Recommended)</option>
                <option value="summary">Standard Summary Card</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Custom OpenGraph Title (Optional)
              </label>
              <input
                type="text"
                value={value.ogTitle || ''}
                onChange={(e) => updateField('ogTitle', e.target.value)}
                placeholder={effectiveTitle}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>

            <div className="pt-2">
              <MediaField
                label="OpenGraph Social Share Image"
                value={value.ogImageId || value.ogImageUrl || ''}
                onChange={(id) => updateField('ogImageId', id || '')}
                accept="image"
                aspectHint="16:9"
                helperText="Recommended dimension: 1200×630px for social previews"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GEO & GENERATIVE ENGINE OPTIMIZATION */}
      {activeTab === 'geo' && (
        <div className="space-y-5">
          <div className="p-3.5 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-900/50 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="text-xs text-blue-900 dark:text-blue-200 leading-relaxed">
              <strong>Generative Engine Optimization (GEO)</strong> ensures AI assistants (ChatGPT, Google AI Overviews, Perplexity, Claude) extract concise, factual entity claims accurately.
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              AI Answer Summary / TL;DR (1–3 Factual Sentences)
            </label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => updateField('summary', e.target.value)}
              placeholder="e.g. CITC delivered a 40% reduction in cloud latency by migrating the client core services to a hybrid multi-region Kubernetes architecture."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-[11px] text-slate-400">
              Injected into `/llms.txt` and highlighted as answer-ready facts for AI crawlers.
            </p>
          </div>

          {/* Custom Schema.org JSON-LD Editor */}
          <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-slate-500" />
                <span>Custom Schema.org JSON-LD (Optional Override)</span>
              </label>
              {jsonLdError ? (
                <span className="text-[10px] font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Invalid JSON
                </span>
              ) : customJsonLd.trim() ? (
                <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Valid JSON
                </span>
              ) : null}
            </div>
            <textarea
              rows={4}
              value={customJsonLd}
              onChange={(e) => handleJsonLdChange(e.target.value)}
              placeholder={`{\n  "@context": "https://schema.org",\n  "@type": "Product",\n  "name": "Cloud Platform"\n}`}
              className="w-full font-mono text-[11px] p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-900 text-emerald-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {jsonLdError && (
              <p className="text-[11px] text-rose-500">{jsonLdError}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


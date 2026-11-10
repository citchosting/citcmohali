'use client';
// apps/admin/src/app/(dashboard)/seo/page.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest } from '@/lib/api';
import {
  Globe,
  Bot,
  FileCode,
  Sparkles,
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  RefreshCw,
  Save,
  Copy,
  ExternalLink,
} from 'lucide-react';
import type { SeoAuditReport, GlobalSeoSettings } from '@citc/shared';

export default function SeoDashboardPage() {
  const { activeSite } = useAuth();
  const siteId = activeSite?.siteId;

  const [activeTab, setActiveTab] = useState<'audit' | 'robots' | 'llms' | 'defaults'>('audit');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Data states
  const [audit, setAudit] = useState<SeoAuditReport | null>(null);
  const [settings, setSettings] = useState<GlobalSeoSettings>({
    titleTemplate: '%s | CITC – The Hub of IT',
    defaultDescription: 'CITC is a global technology consulting and digital engineering company.',
    canonicalBaseUrl: '',
    robotsTxtCustom: '',
    aiCrawlers: {
      GPTBot: true,
      'OAI-SearchBot': true,
      'ChatGPT-User': true,
      ClaudeBot: true,
      'Claude-SearchBot': true,
      PerplexityBot: true,
      'Google-Extended': true,
      'Applebot-Extended': true,
      CCBot: false,
      Bytespider: false,
    },
    organization: {
      name: 'CITC',
      legalName: 'CITC – The Hub of IT Pvt. Ltd.',
      foundingYear: 2008,
      url: 'https://citc.in',
      email: 'contact@citc.in',
      phone: '+91 172 500 0000',
      sameAs: [
        'https://www.linkedin.com/company/citc-hub',
        'https://twitter.com/citchub',
      ],
    },
    socialDefaults: {
      twitterHandle: '@citchub',
    },
  });

  const [llmsPreview, setLlmsPreview] = useState<{ llmsTxt: string; llmsFullTxt: string }>({
    llmsTxt: '',
    llmsFullTxt: '',
  });

  const loadData = useCallback(async () => {
    if (!siteId) return;
    setLoading(true);
    try {
      const [auditRes, settingsRes, llmsRes] = await Promise.all([
        apiRequest<SeoAuditReport>('/admin/seo/audit', { siteId }),
        apiRequest<GlobalSeoSettings>('/admin/seo/settings', { siteId }),
        apiRequest<{ llmsTxt: string; llmsFullTxt: string }>('/public/llms-data'),
      ]);

      if (auditRes) setAudit(auditRes);
      if (settingsRes) setSettings(settingsRes);
      if (llmsRes) setLlmsPreview(llmsRes);
    } catch (err: unknown) {
      setFeedback({ type: 'error', message: (err as Error).message || 'Failed to load SEO data' });
    } finally {
      setLoading(false);
    }
  }, [siteId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveSettings = async () => {
    if (!siteId) return;
    setSaving(true);
    setFeedback(null);
    try {
      await apiRequest('/admin/seo/settings', {
        method: 'PUT',
        siteId,
        body: settings,
      });
      setFeedback({ type: 'success', message: 'SEO configuration saved successfully!' });
      setTimeout(() => setFeedback(null), 4000);
    } catch (err: unknown) {
      setFeedback({ type: 'error', message: (err as Error).message || 'Failed to save settings' });
    } finally {
      setSaving(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setFeedback({ type: 'success', message: 'Copied to clipboard!' });
    setTimeout(() => setFeedback(null), 3000);
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <Globe className="w-6 h-6 text-blue-600" />
            <span>Search &amp; Generative Engine Optimization</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Audit meta hygiene, control AI search engines, manage robots.txt, and configure entity structured data.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Audit</span>
          </button>

          {activeTab !== 'audit' && (
            <button
              onClick={handleSaveSettings}
              disabled={saving}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm cursor-pointer transition-colors disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-px">
        <button
          onClick={() => setActiveTab('audit')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'audit'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>SEO Health Audit</span>
        </button>

        <button
          onClick={() => setActiveTab('robots')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'robots'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <Bot className="w-4 h-4" />
          <span>AI Crawlers &amp; Robots.txt</span>
        </button>

        <button
          onClick={() => setActiveTab('llms')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'llms'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <FileCode className="w-4 h-4" />
          <span>GEO &amp; /llms.txt</span>
        </button>

        <button
          onClick={() => setActiveTab('defaults')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'defaults'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>Meta Defaults &amp; Organization</span>
        </button>
      </div>

      {/* =================================================================== */}
      {/* TAB 1: SEO AUDIT OVERVIEW                                           */}
      {/* =================================================================== */}
      {activeTab === 'audit' && audit && (
        <div className="space-y-6">
          {/* Health Score Card */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            <div className="md:col-span-1 p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center space-y-2 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                SEO Hygiene Score
              </span>
              <div
                className={`text-5xl font-black ${
                  audit.score >= 80
                    ? 'text-emerald-600'
                    : audit.score >= 60
                    ? 'text-amber-500'
                    : 'text-rose-600'
                }`}
              >
                {audit.score}
                <span className="text-xl text-slate-400 font-normal">/100</span>
              </div>
              <p className="text-[11px] text-slate-500 max-w-[200px]">
                {audit.score >= 80
                  ? 'Strong technical foundation. Minimal search friction.'
                  : 'Action required on titles, descriptions or image alt tags.'}
              </p>
            </div>

            <div className="md:col-span-3 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-xs font-semibold text-slate-500">Missing Titles</span>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">
                  {audit.metrics.missingMetaTitle}
                </div>
                <span className="text-[10px] text-slate-400">Pages/collections</span>
              </div>

              <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-xs font-semibold text-slate-500">Missing Descriptions</span>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">
                  {audit.metrics.missingMetaDescription}
                </div>
                <span className="text-[10px] text-slate-400">Pages/collections</span>
              </div>

              <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-xs font-semibold text-slate-500">Duplicate Titles</span>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">
                  {audit.metrics.duplicateTitles}
                </div>
                <span className="text-[10px] text-slate-400">SERP conflict</span>
              </div>

              <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-xs font-semibold text-slate-500">Missing Alt Text</span>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">
                  {audit.metrics.missingAltText}
                </div>
                <span className="text-[10px] text-slate-400">Media images</span>
              </div>
            </div>
          </div>

          {/* Audit Issues Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Actionable Findings &amp; Quality Issues ({audit.issues.length})
                </h3>
                <p className="text-xs text-slate-400">
                  Address these warnings to improve Google and Generative AI visibility.
                </p>
              </div>
            </div>

            {audit.issues.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <span>Zero technical SEO issues detected! Your site structure is pristine.</span>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {audit.issues.map((issue, i) => (
                  <div key={i} className="p-4 flex items-start gap-3.5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    {issue.severity === 'error' ? (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    ) : issue.severity === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    ) : (
                      <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                    )}

                    <div className="flex-1 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {issue.title}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] uppercase font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {issue.entityType}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {issue.message}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: AI CRAWLERS & ROBOTS.TXT                                     */}
      {/* =================================================================== */}
      {activeTab === 'robots' && (
        <div className="space-y-6">
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6 shadow-xs">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Bot className="w-4 h-4 text-blue-600" />
                <span>Generative Engine &amp; AI Search Crawler Directives</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Toggle permission for AI answer engines and foundation model crawlers in your robots.txt.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(settings.aiCrawlers || {}).map(([bot, allowed]) => (
                <div
                  key={bot}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex items-center justify-between"
                >
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{bot}</span>
                    <p className="text-[10px] text-slate-400">
                      {allowed ? 'Allowed in robots.txt' : 'Blocked in robots.txt'}
                    </p>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowed}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          aiCrawlers: {
                            ...settings.aiCrawlers,
                            [bot]: e.target.checked,
                          },
                        })
                      }
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <label className="text-xs font-bold text-slate-900 dark:text-white">
                Custom robots.txt Rules
              </label>
              <textarea
                rows={5}
                value={settings.robotsTxtCustom || ''}
                onChange={(e) => setSettings({ ...settings, robotsTxtCustom: e.target.value })}
                placeholder={'# Additional directives\nDisallow: /internal/\nCrawl-delay: 1'}
                className="w-full font-mono text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-900 text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-[11px] text-slate-400">
                These rules will be appended to your primary domain robots.txt. Non-primary domains will automatically serve Disallow: /.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: GEO & LLMS.TXT PREVIEW                                       */}
      {/* =================================================================== */}
      {activeTab === 'llms' && (
        <div className="space-y-6">
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-blue-600" />
                  <span>Public /llms.txt (llmstxt.org Standard)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Synthesized markdown manifest automatically ingested by ChatGPT, Claude, and Perplexity.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => copyToClipboard(llmsPreview.llmsTxt)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Markdown</span>
                </button>
                <a
                  href="/llms.txt"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 rounded-lg hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>View Endpoint</span>
                </a>
              </div>
            </div>

            <div className="p-4 bg-slate-900 text-slate-200 rounded-xl font-mono text-xs max-h-96 overflow-y-auto whitespace-pre-wrap leading-relaxed border border-slate-800">
              {llmsPreview.llmsTxt || 'Generating /llms.txt...'}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: META DEFAULTS & ORGANIZATION SCHEMA                           */}
      {/* =================================================================== */}
      {activeTab === 'defaults' && (
        <div className="space-y-6">
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Global Search Engine Metadata Defaults
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Global Title Template
                </label>
                <input
                  type="text"
                  value={settings.titleTemplate}
                  onChange={(e) => setSettings({ ...settings, titleTemplate: e.target.value })}
                  placeholder="%s | CITC – The Hub of IT"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <p className="text-[11px] text-slate-400">
                  Use <code>%s</code> as the placeholder for the page title.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Twitter / X Creator Handle
                </label>
                <input
                  type="text"
                  value={settings.socialDefaults?.twitterHandle || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      socialDefaults: {
                        ...settings.socialDefaults,
                        twitterHandle: e.target.value,
                      },
                    })
                  }
                  placeholder="@citchub"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Global Fallback Meta Description
                </label>
                <textarea
                  rows={2}
                  value={settings.defaultDescription}
                  onChange={(e) => setSettings({ ...settings, defaultDescription: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>

            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Organization Structured Data (Schema.org)
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Legal Company Name
                  </label>
                  <input
                    type="text"
                    value={settings.organization?.legalName || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        organization: {
                          ...settings.organization,
                          legalName: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Founding Year
                  </label>
                  <input
                    type="number"
                    value={settings.organization?.foundingYear || 2008}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        organization: {
                          ...settings.organization,
                          foundingYear: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

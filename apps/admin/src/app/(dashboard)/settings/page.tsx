'use client';
// apps/admin/src/app/(dashboard)/settings/page.tsx

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest, ApiError } from '@/lib/api';
import {
  Settings as SettingsIcon,
  Globe,
  Phone,
  Share2,
  Layout,
  PanelBottom,
  MessageCircle,
  Save,
  Check,
  AlertTriangle,
  Plus,
  Trash2,
} from 'lucide-react';

interface SettingsData {
  general?: {
    name?: string;
    tagline?: string;
    logoLightUrl?: string;
    logoDarkUrl?: string;
    faviconUrl?: string;
  };
  contact?: {
    phones?: string[];
    emails?: string[];
    whatsapp?: string;
    address?: string;
  };
  social?: Array<{ platform: string; url: string }>;
  topbar?: {
    enabled?: boolean;
    tickerMessage?: string;
    showPhone?: boolean;
    showEmail?: boolean;
    showSocial?: boolean;
  };
  header?: {
    variant?: 'classic' | 'centered' | 'split' | 'minimal';
    sticky?: boolean;
    transparent?: boolean;
    ctaText?: string;
    ctaUrl?: string;
    showDarkModeToggle?: boolean;
    showSearch?: boolean;
  };
  footer?: {
    variant?: 'columns-4' | 'columns-5' | 'centered' | 'big-cta';
    copyrightText?: string;
    showNewsletter?: boolean;
    aboutText?: string;
  };
  floating?: {
    showWhatsapp?: boolean;
    whatsappNumber?: string;
    whatsappMessage?: string;
    showBackToTop?: boolean;
    cookieConsent?: boolean;
  };
}

const SETTINGS_TABS = [
  { key: 'general', label: 'General', icon: Globe },
  { key: 'contact', label: 'Contact Info', icon: Phone },
  { key: 'social', label: 'Social Networks', icon: Share2 },
  { key: 'header', label: 'Header & Topbar', icon: Layout },
  { key: 'footer', label: 'Footer Layout', icon: PanelBottom },
  { key: 'floating', label: 'Floating & Cookies', icon: MessageCircle },
];

export default function SettingsPage() {
  const { activeSite } = useAuth();
  const siteId = activeSite?.siteId;

  const [activeTab, setActiveTab] = useState<string>('general');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form states for each tab
  const [general, setGeneral] = useState({
    name: '',
    tagline: '',
    logoLightUrl: '',
    logoDarkUrl: '',
    faviconUrl: '',
  });

  const [contact, setContact] = useState({
    phone1: '',
    phone2: '',
    email1: '',
    email2: '',
    whatsapp: '',
    address: '',
  });

  const [social, setSocial] = useState<Array<{ platform: string; url: string }>>([]);

  const [topbar, setTopbar] = useState({
    enabled: true,
    tickerMessage: '',
    showPhone: true,
    showEmail: true,
    showSocial: true,
  });

  const [header, setHeader] = useState<{
    variant: 'classic' | 'centered' | 'split' | 'minimal';
    sticky: boolean;
    transparent: boolean;
    ctaText: string;
    ctaUrl: string;
    showDarkModeToggle: boolean;
    showSearch: boolean;
  }>({
    variant: 'classic',
    sticky: true,
    transparent: false,
    ctaText: 'Get in Touch',
    ctaUrl: '/contact',
    showDarkModeToggle: true,
    showSearch: true,
  });

  const [footer, setFooter] = useState<{
    variant: 'columns-4' | 'columns-5' | 'centered' | 'big-cta';
    copyrightText: string;
    showNewsletter: boolean;
    aboutText: string;
  }>({
    variant: 'columns-5',
    copyrightText: '© {year} {siteName}. All rights reserved.',
    showNewsletter: true,
    aboutText: '',
  });

  const [floating, setFloating] = useState({
    showWhatsapp: true,
    whatsappNumber: '',
    whatsappMessage: 'Hi CITC team, I would like to inquire about your software services.',
    showBackToTop: true,
    cookieConsent: true,
  });

  // Fetch settings from API
  const fetchSettings = async () => {
    if (!siteId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<SettingsData>('/admin/settings', { siteId });

      if (res.general) {
        setGeneral({
          name: res.general.name || '',
          tagline: res.general.tagline || '',
          logoLightUrl: res.general.logoLightUrl || '',
          logoDarkUrl: res.general.logoDarkUrl || '',
          faviconUrl: res.general.faviconUrl || '',
        });
      }

      if (res.contact) {
        setContact({
          phone1: res.contact.phones?.[0] || '',
          phone2: res.contact.phones?.[1] || '',
          email1: res.contact.emails?.[0] || '',
          email2: res.contact.emails?.[1] || '',
          whatsapp: res.contact.whatsapp || '',
          address: res.contact.address || '',
        });
      }

      if (res.social) {
        setSocial(res.social || []);
      }

      if (res.topbar) {
        setTopbar({
          enabled: res.topbar.enabled ?? true,
          tickerMessage: res.topbar.tickerMessage || '',
          showPhone: res.topbar.showPhone ?? true,
          showEmail: res.topbar.showEmail ?? true,
          showSocial: res.topbar.showSocial ?? true,
        });
      }

      if (res.header) {
        setHeader({
          variant: res.header.variant || 'classic',
          sticky: res.header.sticky ?? true,
          transparent: res.header.transparent ?? false,
          ctaText: res.header.ctaText || 'Get in Touch',
          ctaUrl: res.header.ctaUrl || '/contact',
          showDarkModeToggle: res.header.showDarkModeToggle ?? true,
          showSearch: res.header.showSearch ?? true,
        });
      }

      if (res.footer) {
        setFooter({
          variant: res.footer.variant || 'columns-5',
          copyrightText: res.footer.copyrightText || '© {year} {siteName}. All rights reserved.',
          showNewsletter: res.footer.showNewsletter ?? true,
          aboutText: res.footer.aboutText || '',
        });
      }

      if (res.floating) {
        setFloating({
          showWhatsapp: res.floating.showWhatsapp ?? true,
          whatsappNumber: res.floating.whatsappNumber || '',
          whatsappMessage:
            res.floating.whatsappMessage ||
            'Hi CITC team, I would like to inquire about your software services.',
          showBackToTop: res.floating.showBackToTop ?? true,
          cookieConsent: res.floating.cookieConsent ?? true,
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to load settings';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, [siteId]);

  const handleSaveTab = async (tabKey: string) => {
    if (!siteId) return;
    setSaving(true);
    setError(null);
    try {
      let bodyData: unknown = {};

      if (tabKey === 'general') {
        bodyData = general;
      } else if (tabKey === 'contact') {
        bodyData = {
          phones: [contact.phone1, contact.phone2].filter(Boolean),
          emails: [contact.email1, contact.email2].filter(Boolean),
          whatsapp: contact.whatsapp,
          address: contact.address,
        };
      } else if (tabKey === 'social') {
        bodyData = social;
      } else if (tabKey === 'header') {
        // Save both header and topbar
        await apiRequest('/admin/settings/topbar', {
          method: 'PATCH',
          siteId,
          body: topbar,
        });
        bodyData = header;
      } else if (tabKey === 'footer') {
        bodyData = footer;
      } else if (tabKey === 'floating') {
        bodyData = floating;
      }

      await apiRequest(`/admin/settings/${tabKey}`, {
        method: 'PATCH',
        siteId,
        body: bodyData,
      });

      setSuccess(`Settings saved for ${tabKey} and live site revalidated.`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to save settings';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <SettingsIcon className="w-6 h-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Site Settings</h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Configure site branding, logos, contact channels, header layouts, footers, and floating tools.
          </p>
        </div>

        <button
          onClick={() => handleSaveTab(activeTab)}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm transition-colors cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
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

      {/* Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-2 border-b border-slate-200">
        {SETTINGS_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 max-w-4xl">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading settings...</div>
        ) : (
          <div>
            {/* 1. GENERAL TAB */}
            {activeTab === 'general' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                  General Branding
                </h3>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Site Name</label>
                    <input
                      type="text"
                      value={general.name}
                      onChange={(e) => setGeneral({ ...general, name: e.target.value })}
                      placeholder="CITC – The Hub of IT Pvt. Ltd."
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Site Tagline</label>
                    <input
                      type="text"
                      value={general.tagline}
                      onChange={(e) => setGeneral({ ...general, tagline: e.target.value })}
                      placeholder="Empowering Enterprises with Scalable Cloud & Software Solutions"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Logo (Light Background) URL
                      </label>
                      <input
                        type="text"
                        value={general.logoLightUrl}
                        onChange={(e) => setGeneral({ ...general, logoLightUrl: e.target.value })}
                        placeholder="/uploads/... or https://..."
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Logo (Dark Background) URL
                      </label>
                      <input
                        type="text"
                        value={general.logoDarkUrl}
                        onChange={(e) => setGeneral({ ...general, logoDarkUrl: e.target.value })}
                        placeholder="/uploads/... or https://..."
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Favicon URL</label>
                    <input
                      type="text"
                      value={general.faviconUrl}
                      onChange={(e) => setGeneral({ ...general, faviconUrl: e.target.value })}
                      placeholder="/favicon.ico"
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 2. CONTACT INFO TAB */}
            {activeTab === 'contact' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                  Contact Information
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Primary Phone</label>
                    <input
                      type="text"
                      value={contact.phone1}
                      onChange={(e) => setContact({ ...contact, phone1: e.target.value })}
                      placeholder="+91 172 1234567"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Secondary Phone</label>
                    <input
                      type="text"
                      value={contact.phone2}
                      onChange={(e) => setContact({ ...contact, phone2: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Primary Email</label>
                    <input
                      type="email"
                      value={contact.email1}
                      onChange={(e) => setContact({ ...contact, email1: e.target.value })}
                      placeholder="info@citc.com"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Support Email</label>
                    <input
                      type="email"
                      value={contact.email2}
                      onChange={(e) => setContact({ ...contact, email2: e.target.value })}
                      placeholder="support@citc.com"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Direct WhatsApp Number
                    </label>
                    <input
                      type="text"
                      value={contact.whatsapp}
                      onChange={(e) => setContact({ ...contact, whatsapp: e.target.value })}
                      placeholder="+919876543210"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Headquarters Address
                    </label>
                    <textarea
                      rows={2}
                      value={contact.address}
                      onChange={(e) => setContact({ ...contact, address: e.target.value })}
                      placeholder="Plot No. 12, IT Park, Chandigarh, India"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 3. SOCIAL NETWORKS TAB */}
            {activeTab === 'social' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-sm font-bold text-slate-900">Social Media Profiles</h3>
                  <button
                    onClick={() => setSocial([...social, { platform: 'linkedin', url: 'https://' }])}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Profile</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {social.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center">
                      No social links configured. Click "Add Profile" to add one.
                    </p>
                  ) : (
                    social.map((s, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <select
                          value={s.platform}
                          onChange={(e) => {
                            const updated = [...social];
                            if (updated[idx]) {
                              updated[idx] = { ...updated[idx], platform: e.target.value };
                              setSocial(updated);
                            }
                          }}
                          className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-800 w-36"
                        >
                          <option value="linkedin">LinkedIn</option>
                          <option value="twitter">Twitter / X</option>
                          <option value="github">GitHub</option>
                          <option value="facebook">Facebook</option>
                          <option value="instagram">Instagram</option>
                          <option value="youtube">YouTube</option>
                        </select>

                        <input
                          type="text"
                          value={s.url}
                          onChange={(e) => {
                            const updated = [...social];
                            if (updated[idx]) {
                              updated[idx] = { ...updated[idx], url: e.target.value };
                              setSocial(updated);
                            }
                          }}
                          placeholder="https://..."
                          className="flex-1 px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-800"
                        />

                        <button
                          onClick={() => {
                            const updated = [...social];
                            updated.splice(idx, 1);
                            setSocial(updated);
                          }}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* 4. HEADER & TOPBAR TAB */}
            {activeTab === 'header' && (
              <div className="space-y-6">
                {/* Topbar Settings */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                    Topbar Announcement Bar
                  </h3>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="topbar-enabled"
                      checked={topbar.enabled}
                      onChange={(e) => setTopbar({ ...topbar, enabled: e.target.checked })}
                      className="rounded border-slate-300 text-blue-600 cursor-pointer"
                    />
                    <label htmlFor="topbar-enabled" className="text-xs font-medium text-slate-700 cursor-pointer">
                      Enable Topbar across the site
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Ticker / Announcement Message
                    </label>
                    <input
                      type="text"
                      value={topbar.tickerMessage}
                      onChange={(e) => setTopbar({ ...topbar, tickerMessage: e.target.value })}
                      placeholder="🚀 CITC Sapphire 2.0 Cloud Platform Released! Schedule a Demo."
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800"
                    />
                  </div>

                  <div className="flex flex-wrap gap-4 pt-1">
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={topbar.showPhone}
                        onChange={(e) => setTopbar({ ...topbar, showPhone: e.target.checked })}
                        className="rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>Show Phone Number</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={topbar.showEmail}
                        onChange={(e) => setTopbar({ ...topbar, showEmail: e.target.checked })}
                        className="rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>Show Email Address</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={topbar.showSocial}
                        onChange={(e) => setTopbar({ ...topbar, showSocial: e.target.checked })}
                        className="rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>Show Social Icons</span>
                    </label>
                  </div>
                </div>

                {/* Header Navigation Settings */}
                <div className="space-y-4 pt-4 border-t border-slate-200">
                  <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                    Header Navigation Layout
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Header Variant
                      </label>
                      <select
                        value={header.variant}
                        onChange={(e) =>
                          setHeader({
                            ...header,
                            variant: e.target.value as 'classic' | 'centered' | 'split' | 'minimal',
                          })
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800"
                      >
                        <option value="classic">Classic (Logo Left, Links Middle, CTA Right)</option>
                        <option value="centered">Centered (Logo Top Center, Navigation Below)</option>
                        <option value="split">Split (Logo Middle, Links Left and Right)</option>
                        <option value="minimal">Minimal (Logo Left, Hamburger / Actions Right)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        CTA Button Label
                      </label>
                      <input
                        type="text"
                        value={header.ctaText}
                        onChange={(e) => setHeader({ ...header, ctaText: e.target.value })}
                        placeholder="Get in Touch"
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        CTA Button Link
                      </label>
                      <input
                        type="text"
                        value={header.ctaUrl}
                        onChange={(e) => setHeader({ ...header, ctaUrl: e.target.value })}
                        placeholder="/contact"
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-2">
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={header.sticky}
                        onChange={(e) => setHeader({ ...header, sticky: e.target.checked })}
                        className="rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>Sticky Header on scroll</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={header.transparent}
                        onChange={(e) => setHeader({ ...header, transparent: e.target.checked })}
                        className="rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>Transparent over Hero section</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={header.showDarkModeToggle}
                        onChange={(e) =>
                          setHeader({ ...header, showDarkModeToggle: e.target.checked })
                        }
                        className="rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>Show Dark Mode toggle</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* 5. FOOTER TAB */}
            {activeTab === 'footer' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                  Footer Layout & Details
                </h3>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Footer Variant</label>
                  <select
                    value={footer.variant}
                    onChange={(e) =>
                      setFooter({
                        ...footer,
                        variant: e.target.value as 'columns-4' | 'columns-5' | 'centered' | 'big-cta',
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800"
                  >
                    <option value="columns-5">5 Columns (Brand + 3 Navigation Menus + Newsletter)</option>
                    <option value="columns-4">4 Columns (Standard Enterprise Layout)</option>
                    <option value="big-cta">Big CTA Banner + Columns</option>
                    <option value="centered">Centered Minimal Footer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Company About Description
                  </label>
                  <textarea
                    rows={3}
                    value={footer.aboutText}
                    onChange={(e) => setFooter({ ...footer, aboutText: e.target.value })}
                    placeholder="Short mission description displayed beneath brand logo in footer..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Copyright Notice Template
                  </label>
                  <input
                    type="text"
                    value={footer.copyrightText}
                    onChange={(e) => setFooter({ ...footer, copyrightText: e.target.value })}
                    placeholder="© {year} {siteName}. All rights reserved."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Variables available: {'{year}'} (current year) and {'{siteName}'} (site name).
                  </p>
                </div>

                <div className="pt-2">
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={footer.showNewsletter}
                      onChange={(e) => setFooter({ ...footer, showNewsletter: e.target.checked })}
                      className="rounded border-slate-300 text-blue-600 cursor-pointer"
                    />
                    <span>Show Newsletter Subscription form</span>
                  </label>
                </div>
              </div>
            )}

            {/* 6. FLOATING & COOKIES TAB */}
            {activeTab === 'floating' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                  Floating Widgets & User Consent
                </h3>

                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-3">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={floating.showWhatsapp}
                        onChange={(e) => setFloating({ ...floating, showWhatsapp: e.target.checked })}
                        className="rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>Enable Floating WhatsApp Chat Widget</span>
                    </label>

                    {floating.showWhatsapp && (
                      <div className="space-y-2 pt-2">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            WhatsApp Number (international format with country code)
                          </label>
                          <input
                            type="text"
                            value={floating.whatsappNumber}
                            onChange={(e) =>
                              setFloating({ ...floating, whatsappNumber: e.target.value })
                            }
                            placeholder="+919876543210"
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Pre-filled Initial Chat Message
                          </label>
                          <input
                            type="text"
                            value={floating.whatsappMessage}
                            onChange={(e) =>
                              setFloating({ ...floating, whatsappMessage: e.target.value })
                            }
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-800"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 pt-2">
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={floating.showBackToTop}
                        onChange={(e) => setFloating({ ...floating, showBackToTop: e.target.checked })}
                        className="rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>Show "Back to Top" smooth scroll button</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={floating.cookieConsent}
                        onChange={(e) => setFloating({ ...floating, cookieConsent: e.target.checked })}
                        className="rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>Enable GDPR / Privacy Cookie Consent Banner</span>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

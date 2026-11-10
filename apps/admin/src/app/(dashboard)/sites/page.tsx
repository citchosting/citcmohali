'use client';
// apps/admin/src/app/(dashboard)/sites/page.tsx

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { api } from '@/lib/api';
import {
  Globe,
  Plus,
  Copy,
  Trash2,
  ExternalLink,
  Shield,
  Palette,
  Check,
  AlertCircle,
  X,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';

interface Domain {
  id: string;
  siteId: string;
  host: string;
  isPrimary: boolean;
  redirectToPrimary: boolean;
  verified: boolean;
}

interface Theme {
  id: string;
  name: string;
  slug: string;
  tokens?: any;
}

interface Site {
  id: string;
  name: string;
  key: string;
  defaultLocale: string;
  locales: string[];
  activeThemeId?: string;
  maintenance: boolean;
  createdAt: string;
  domains: Domain[];
  theme?: Theme | null;
}

export default function SitesPage() {
  const { user, refreshUser } = useAuth();
  const [sites, setSites] = useState<Site[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Clone Modal State
  const [cloneModalOpen, setCloneModalOpen] = useState(false);
  const [sourceSite, setSourceSite] = useState<Site | null>(null);
  const [cloneForm, setCloneForm] = useState({
    name: '',
    key: '',
    domain: '',
    themeId: '',
    copyContent: true,
  });
  const [isCloning, setIsCloning] = useState(false);

  // Domains Manager Modal State
  const [domainModalSite, setDomainModalSite] = useState<Site | null>(null);
  const [newDomainHost, setNewDomainHost] = useState('');
  const [isAddingDomain, setIsAddingDomain] = useState(false);

  // New Site Modal State
  const [newSiteModalOpen, setNewSiteModalOpen] = useState(false);
  const [newSiteForm, setNewSiteForm] = useState({
    name: '',
    key: '',
    domain: '',
    activeThemeId: '',
  });
  const [isCreatingSite, setIsCreatingSite] = useState(false);

  async function loadData() {
    setIsLoading(true);
    setError(null);
    try {
      const [sitesData, themesData] = await Promise.all([
        api.get<Site[]>('/admin/sites'),
        api.get<Theme[]>('/admin/themes'),
      ]);
      setSites(sitesData);
      setThemes(themesData);
    } catch (err: any) {
      setError(err?.message || 'Failed to load sites');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // Open Clone Modal
  const handleOpenClone = (site: Site) => {
    setSourceSite(site);
    setCloneForm({
      name: `${site.name} (Clone)`,
      key: `${site.key}-clone`,
      domain: '',
      themeId: site.activeThemeId || (themes[0]?.id ?? ''),
      copyContent: true,
    });
    setCloneModalOpen(true);
  };

  // Submit Clone
  const handleCloneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceSite) return;
    setIsCloning(true);
    try {
      await api.post(`/admin/sites/${sourceSite.id}/clone`, cloneForm);
      setCloneModalOpen(false);
      await loadData();
      await refreshUser();
    } catch (err: any) {
      alert(err?.message || 'Failed to clone site');
    } finally {
      setIsCloning(false);
    }
  };

  // Create Site Submit
  const handleCreateSite = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingSite(true);
    try {
      await api.post('/admin/sites', newSiteForm);
      setNewSiteModalOpen(false);
      setNewSiteForm({ name: '', key: '', domain: '', activeThemeId: '' });
      await loadData();
      await refreshUser();
    } catch (err: any) {
      alert(err?.message || 'Failed to create site');
    } finally {
      setIsCreatingSite(false);
    }
  };

  // Add Domain
  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domainModalSite || !newDomainHost.trim()) return;
    setIsAddingDomain(true);
    try {
      await api.post(`/admin/sites/${domainModalSite.id}/domains`, {
        host: newDomainHost.trim(),
        isPrimary: false,
      });
      setNewDomainHost('');
      await loadData();
      // refresh domainModalSite
      const updatedSites = await api.get<Site[]>('/admin/sites');
      const found = updatedSites.find((s) => s.id === domainModalSite.id);
      if (found) setDomainModalSite(found);
    } catch (err: any) {
      alert(err?.message || 'Failed to add domain');
    } finally {
      setIsAddingDomain(false);
    }
  };

  // Set Primary Domain
  const handleSetPrimary = async (siteId: string, domainId: string) => {
    try {
      await api.patch(`/admin/sites/${siteId}/domains/${domainId}/primary`, {});
      await loadData();
      const updatedSites = await api.get<Site[]>('/admin/sites');
      if (domainModalSite && domainModalSite.id === siteId) {
        const found = updatedSites.find((s) => s.id === siteId);
        if (found) setDomainModalSite(found);
      }
    } catch (err: any) {
      alert(err?.message || 'Failed to update primary domain');
    }
  };

  // Remove Domain
  const handleRemoveDomain = async (siteId: string, domainId: string) => {
    if (!confirm('Are you sure you want to remove this domain?')) return;
    try {
      await api.delete(`/admin/sites/${siteId}/domains/${domainId}`);
      await loadData();
      const updatedSites = await api.get<Site[]>('/admin/sites');
      if (domainModalSite && domainModalSite.id === siteId) {
        const found = updatedSites.find((s) => s.id === siteId);
        if (found) setDomainModalSite(found);
      }
    } catch (err: any) {
      alert(err?.message || 'Failed to remove domain');
    }
  };

  if (!user?.isSuperAdmin) {
    return (
      <div className="p-8 text-center bg-white rounded-xl border border-slate-200">
        <Shield className="w-10 h-10 text-amber-500 mx-auto mb-3" />
        <h2 className="text-base font-bold text-slate-800">Super Admin Access Required</h2>
        <p className="text-xs text-slate-500 mt-1">
          Managing sites, host bindings and cloning requires global Super Administrator rights.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Sites & Domains</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage multi-site instances, clone full sites in seconds, and map custom hostnames with on-demand TLS.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => loadData()}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setNewSiteModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Site</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Sites Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {sites.map((site) => {
          const primaryDomain = site.domains.find((d) => d.isPrimary) || site.domains[0];
          return (
            <div
              key={site.id}
              className="bg-white rounded-xl border border-slate-200/90 shadow-xs hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600">
                      <Globe className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{site.name}</h3>
                      <p className="text-[11px] font-mono text-slate-400">{site.key}</p>
                    </div>
                  </div>
                  {site.maintenance && (
                    <span className="text-[10px] font-semibold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                      Maintenance
                    </span>
                  )}
                </div>

                {/* Primary domain & theme badges */}
                <div className="space-y-2 mt-4 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Primary Domain:</span>
                    <span className="font-medium font-mono text-slate-800 truncate max-w-[160px]">
                      {primaryDomain ? primaryDomain.host : 'No domain mapped'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Theme Preset:</span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <Palette className="w-3.5 h-3.5 text-blue-500" />
                      <span>{site.theme?.name || 'Default Sapphire'}</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Domains Count:</span>
                    <span className="font-semibold text-slate-700">{site.domains.length} domains</span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Locales:</span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {site.locales.join(', ')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="p-4 bg-slate-50/70 border-t border-slate-100 rounded-b-xl flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setDomainModalSite(site)}
                  className="px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-white text-slate-700 text-xs font-medium transition-colors"
                >
                  Manage Domains
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenClone(site)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-colors"
                    title="Clone entire site, content and settings"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Clone</span>
                  </button>
                  {primaryDomain && (
                    <a
                      href={`http://${primaryDomain.host}:3000`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-white transition-colors"
                      title="Open public website"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* CLONE SITE MODAL */}
      {cloneModalOpen && sourceSite && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Clone Site</h3>
                <p className="text-xs text-slate-500">
                  Source: <span className="font-semibold text-slate-700">{sourceSite.name}</span>
                </p>
              </div>
              <button
                onClick={() => setCloneModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCloneSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  New Site Name *
                </label>
                <input
                  type="text"
                  required
                  value={cloneForm.name}
                  onChange={(e) => setCloneForm({ ...cloneForm, name: e.target.value })}
                  placeholder="e.g. CITC Enterprise Demo 3"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Unique Key (Slug) *
                </label>
                <input
                  type="text"
                  required
                  value={cloneForm.key}
                  onChange={(e) => setCloneForm({ ...cloneForm, key: e.target.value })}
                  placeholder="e.g. citc-demo-3"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Primary Domain Hostname *
                </label>
                <input
                  type="text"
                  required
                  value={cloneForm.domain}
                  onChange={(e) => setCloneForm({ ...cloneForm, domain: e.target.value })}
                  placeholder="e.g. site3.localhost"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Hostname without protocol or port. Caddy will issue certificates on-demand.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Theme Preset for New Site
                </label>
                <select
                  value={cloneForm.themeId}
                  onChange={(e) => setCloneForm({ ...cloneForm, themeId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                >
                  {themes.map((th) => (
                    <option key={th.id} value={th.id}>
                      {th.name} ({th.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="copyContent"
                  checked={cloneForm.copyContent}
                  onChange={(e) => setCloneForm({ ...cloneForm, copyContent: e.target.checked })}
                  className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                />
                <label htmlFor="copyContent" className="text-xs text-slate-700 font-medium">
                  Copy all pages, services, portfolios, blog posts, FAQs and menus
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCloneModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg text-xs font-medium hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCloning}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold shadow-xs disabled:opacity-50"
                >
                  {isCloning ? 'Cloning Site...' : 'Clone Site Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DOMAINS MANAGER MODAL */}
      {domainModalSite && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Manage Domains</h3>
                <p className="text-xs text-slate-500">{domainModalSite.name}</p>
              </div>
              <button
                onClick={() => setDomainModalSite(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Add Domain Form */}
              <form onSubmit={handleAddDomain} className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newDomainHost}
                  onChange={(e) => setNewDomainHost(e.target.value)}
                  placeholder="e.g. citc.de or demo.company.com"
                  className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
                <button
                  type="submit"
                  disabled={isAddingDomain}
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
                >
                  {isAddingDomain ? 'Adding...' : 'Add Domain'}
                </button>
              </form>

              {/* Domains List */}
              <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden mt-4">
                {domainModalSite.domains.map((dom) => (
                  <div key={dom.id} className="p-3 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-medium text-slate-800">{dom.host}</span>
                      {dom.isPrimary ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[10px]">
                          Primary
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">Redirects to Primary</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {!dom.isPrimary && (
                        <button
                          type="button"
                          onClick={() => handleSetPrimary(domainModalSite.id, dom.id)}
                          className="px-2 py-1 rounded bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-[11px] font-medium"
                        >
                          Make Primary
                        </button>
                      )}
                      {domainModalSite.domains.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveDomain(domainModalSite.id, dom.id)}
                          className="p-1 rounded text-red-500 hover:bg-red-50"
                          title="Remove domain"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setDomainModalSite(null)}
                className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg text-xs font-medium hover:bg-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW SITE MODAL */}
      {newSiteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Create New Site</h3>
                <p className="text-xs text-slate-500">Blank multi-tenant site instance</p>
              </div>
              <button
                onClick={() => setNewSiteModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSite} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Site Name *
                </label>
                <input
                  type="text"
                  required
                  value={newSiteForm.name}
                  onChange={(e) => setNewSiteForm({ ...newSiteForm, name: e.target.value })}
                  placeholder="e.g. CITC Germany Branch"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Unique Key (Slug) *
                </label>
                <input
                  type="text"
                  required
                  value={newSiteForm.key}
                  onChange={(e) => setNewSiteForm({ ...newSiteForm, key: e.target.value })}
                  placeholder="e.g. citc-germany"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Initial Domain
                </label>
                <input
                  type="text"
                  value={newSiteForm.domain}
                  onChange={(e) => setNewSiteForm({ ...newSiteForm, domain: e.target.value })}
                  placeholder="e.g. de.localhost"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Active Theme
                </label>
                <select
                  value={newSiteForm.activeThemeId}
                  onChange={(e) =>
                    setNewSiteForm({ ...newSiteForm, activeThemeId: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                >
                  <option value="">Default Preset</option>
                  {themes.map((th) => (
                    <option key={th.id} value={th.id}>
                      {th.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewSiteModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg text-xs font-medium hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingSite}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold shadow-xs disabled:opacity-50"
                >
                  {isCreatingSite ? 'Creating...' : 'Create Site'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


// apps/web/src/lib/site-context.ts
import { headers } from 'next/headers';
import type { ThemeTokens } from '@citc/theme';
import { PRESET_SAPPHIRE_CORPORATE } from '@citc/theme';

export interface SiteMenuItem {
  id: string;
  label: string;
  url: string;
  target?: '_self' | '_blank';
  badge?: string;
  children?: SiteMenuItem[];
  isMega?: boolean;
  megaColumns?: Array<{
    title: string;
    items: Array<{
      id: string;
      label: string;
      url: string;
      description?: string;
      badge?: string;
    }>;
  }>;
}

export interface SiteContextData {
  site: {
    id: string;
    key: string;
    name: string;
    defaultLocale: string;
    locales: string[];
    maintenance: boolean;
  };
  theme: {
    id: string;
    name: string;
    tokens: ThemeTokens;
    customCss: string | null;
  };
  settings: {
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
    integrations?: {
      ga4Id?: string;
      gtmId?: string;
      metaPixelId?: string;
      clarityId?: string;
    };
    seo?: Record<string, unknown>;
  };
  menus: {
    header?: SiteMenuItem[];
    topbar?: SiteMenuItem[];
    'footer-1'?: SiteMenuItem[];
    'footer-2'?: SiteMenuItem[];
    'footer-3'?: SiteMenuItem[];
    'footer-4'?: SiteMenuItem[];
    legal?: SiteMenuItem[];
    [key: string]: SiteMenuItem[] | undefined;
  };
  locations: unknown[];
}

export async function getSiteContext(): Promise<SiteContextData> {
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost';

  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  const apiToken = process.env.PUBLIC_API_TOKEN || '';

  try {
    const res = await fetch(`${apiUrl}/public/site-context?host=${encodeURIComponent(host)}`, {
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'X-Site-Host': host,
      },
      next: {
        // Tag will be revalidated via /api/revalidate on theme/settings update
        tags: [`site-host:${host}`],
        revalidate: 3600, // Fallback revalidation: 1 hour
      },
    });

    if (res.ok) {
      const data = await res.json();
      return data;
    }
  } catch (err) {
    console.error('Failed to fetch site context from API:', err);
  }

  // Graceful fallback for offline / test
  return {
    site: {
      id: 'default',
      key: 'citc-main',
      name: 'CITC – The Hub of IT',
      defaultLocale: 'en',
      locales: ['en'],
      maintenance: false,
    },
    theme: {
      id: PRESET_SAPPHIRE_CORPORATE.id,
      name: PRESET_SAPPHIRE_CORPORATE.name,
      tokens: PRESET_SAPPHIRE_CORPORATE.tokens,
      customCss: null,
    },
    settings: {
      general: { name: 'CITC – The Hub of IT' },
      header: { variant: 'classic', sticky: true },
      footer: { variant: 'columns-4' },
      floating: { showWhatsapp: true, showBackToTop: true, cookieConsent: true },
    },
    menus: {},
    locations: [],
  };
}

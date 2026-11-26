// apps/web/src/app/layout.tsx
import React from 'react';
import type { Metadata } from 'next';
import { getSiteContext } from '@/lib/site-context';
import { tokensToCss, getGoogleFontsUrl } from '@citc/theme';
import { Topbar } from '@/components/layout/topbar';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { FloatingElements } from '@/components/layout/floating-elements';
import { LeadPopup } from '@/components/layout/lead-popup';
import { CounsellingModal } from '@/components/layout/counselling-modal';
import { StickyMobileBar } from '@/components/layout/sticky-mobile-bar';
import { MaintenanceView } from '@/components/layout/maintenance';
import { Analytics } from '@/components/layout/analytics';
import { buildOrganizationSchema, buildWebSiteSchema, buildEducationalOrganizationSchema } from '@citc/shared';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const context = await getSiteContext();
  const title = context.settings.general?.name || context.site.name || 'CITC – The Hub of IT';
  const tagline = context.settings.general?.tagline || 'Leading IT Solutions & Cloud Architecture';

  return {
    title: {
      default: `${title} | ${tagline}`,
      template: `%s | ${title}`,
    },
    description: tagline,
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await getSiteContext();
  const { site, theme, settings, menus } = context;

  // If site is in maintenance mode, show maintenance view
  if (site.maintenance) {
    return (
      <html lang={site.defaultLocale || 'en'}>
        <body>
          <MaintenanceView siteName={site.name} contact={settings.contact} />
        </body>
      </html>
    );
  }

  // 1. Generate dynamic CSS variables from Theme Tokens
  const themeCss = tokensToCss(theme.tokens, theme.customCss || undefined);

  // 2. Resolve Google Fonts URL for heading and body font
  const headingFont = theme.tokens.typography.headingFont.family;
  const bodyFont = theme.tokens.typography.bodyFont.family;
  const googleFontsUrl = getGoogleFontsUrl([headingFont, bodyFont]);

  // 3. Variant attributes for body
  const buttonShape = theme.tokens.buttons?.shape || 'rounded';
  const cardStyle = theme.tokens.cards?.style || 'bordered';
  const animationMode = theme.tokens.effects?.animations || 'subtle';

  // 4. Construct JSON-LD Structured Data
  const siteUrl = 'https://citc.in';
  const orgSchema = context.centre?.profile
    ? buildEducationalOrganizationSchema({
        name: context.centre.profile.fullName || `CITC ${context.centre.profile.name}`,
        description: context.centre.profile.shortDescription,
        url: siteUrl,
        phone: context.centre.profile.phones?.[0] || settings.contact?.phones?.[0],
        email: context.centre.profile.email || settings.contact?.emails?.[0],
        address: context.centre.profile.address,
      })
    : buildOrganizationSchema({
        name: settings.general?.name || site.name || 'CITC',
        legalName: 'CITC – The Hub of IT Pvt. Ltd.',
        url: siteUrl,
        logoUrl: settings.general?.logoLightUrl,
        phone: settings.contact?.phones?.[0],
        email: settings.contact?.emails?.[0],
        sameAs: (settings.social || []).map((s: any) => s.url).filter(Boolean),
      });

  const websiteSchema = buildWebSiteSchema({
    name: settings.general?.name || site.name || 'CITC',
    url: siteUrl,
  });

  return (
    <html lang={site.defaultLocale || 'en'} suppressHydrationWarning>
      <head>
        {/* Anti-FOUC script: set data-theme and dark class from cookie or system preference before render */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var mode = "${theme.tokens.mode || 'auto'}";
                  function applyTheme(t) {
                    document.documentElement.setAttribute("data-theme", t);
                    if (t === "dark") {
                      document.documentElement.classList.add("dark");
                    } else {
                      document.documentElement.classList.remove("dark");
                    }
                  }
                  if (mode === "dark-only") {
                    applyTheme("dark");
                    return;
                  }
                  if (mode === "light-only") {
                    applyTheme("light");
                    return;
                  }
                  var match = document.cookie.match(new RegExp('(^| )theme=([^;]+)'));
                  if (match) {
                    applyTheme(match[2]);
                  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
                    applyTheme("dark");
                  } else {
                    applyTheme("light");
                  }
                } catch (e) {}
              })();
            `,
          }}
        />

        {/* Structured Data: Organization & WebSite JSON-LD */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />

        {/* Google Fonts preload/stylesheet */}
        {googleFontsUrl && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link rel="stylesheet" href={googleFontsUrl} />
          </>
        )}

        {/* Dynamic theme tokens injected as CSS variables */}
        <style
          id="citc-theme-tokens"
          dangerouslySetInnerHTML={{ __html: themeCss }}
        />
      </head>

      <body
        data-buttons={buttonShape}
        data-cards={cardStyle}
        data-animations={animationMode}
        className="min-h-screen flex flex-col bg-[var(--color-background)] text-[var(--color-foreground)] transition-colors pb-12 lg:pb-0"
      >
        {/* Skip to Content link for accessibility (WCAG AA) */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 z-50 px-4 py-2 bg-blue-600 text-white rounded-lg shadow-lg font-semibold text-xs"
        >
          Skip to content
        </a>

        {/* Topbar */}
        <Topbar
          settings={settings.topbar}
          contact={settings.contact}
          social={settings.social}
        />

        {/* Header / Navbar */}
        <Header
          siteName={settings.general?.name || site.name}
          logoUrl={settings.general?.logoLightUrl}
          menuItems={menus.header}
          settings={settings.header}
          contact={settings.contact}
        />

        {/* Main page content slot */}
        <main id="main-content" className="flex-1 flex flex-col">
          {children}
        </main>

        {/* Footer */}
        <Footer
          siteName={settings.general?.name || site.name}
          logoUrl={settings.general?.logoLightUrl}
          settings={settings.footer}
          contact={settings.contact}
          social={settings.social}
          menus={menus}
          centre={context.centre}
        />

        {/* Floating Utilities (WhatsApp button, Back to Top, Cookie Consent) */}
        <FloatingElements settings={settings.floating} />

        {/* Lead Capture Popup Modal */}
        <LeadPopup />

        {/* Global Counselling Modal & Sticky Mobile Bar */}
        <CounsellingModal
          phone={context.centre?.profile.phones?.[0] || settings.contact?.phones?.[0]}
          whatsapp={context.centre?.profile.whatsappNumber || settings.contact?.whatsapp}
          leadResponsePromise={context.centre?.profile.leadResponsePromise}
        />
        <StickyMobileBar
          phone={context.centre?.profile.phones?.[0] || settings.contact?.phones?.[0]}
          whatsapp={context.centre?.profile.whatsappNumber || settings.contact?.whatsapp}
        />

        {/* Analytics & Tracking Scripts (loaded after cookie consent) */}
        <Analytics integrations={settings.integrations} />
      </body>
    </html>
  );
}

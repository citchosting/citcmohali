'use client';
// apps/web/src/components/layout/footer.tsx
import React, { useState } from 'react';
import Link from 'next/link';
import {
  Mail,
  Phone,
  MapPin,
  Send,
  CheckCircle2,
} from 'lucide-react';
import { SocialIcon } from './social-icons';
import type { CentreContext } from '@citc/shared';

interface MenuItem {
  id: string;
  label: string;
  url: string;
  target?: '_self' | '_blank';
}

interface FooterProps {
  siteName: string;
  logoUrl?: string;
  settings?: {
    variant?: 'columns-4' | 'columns-5' | 'centered' | 'big-cta';
    copyrightText?: string;
    showNewsletter?: boolean;
    aboutText?: string;
  };
  contact?: {
    phones?: string[];
    emails?: string[];
    address?: string;
  };
  social?: Array<{ platform: string; url: string }>;
  menus?: {
    'footer-1'?: MenuItem[];
    'footer-2'?: MenuItem[];
    'footer-3'?: MenuItem[];
    'footer-4'?: MenuItem[];
    legal?: MenuItem[];
  };
  centre?: CentreContext;
}

export function Footer({
  siteName,
  logoUrl,
  settings,
  contact,
  social = [],
  menus = {},
  centre,
}: FooterProps) {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const currentYear = new Date().getFullYear();
  const rawCopyright = settings?.copyrightText || `© {year} {siteName}. All rights reserved.`;
  const copyright = rawCopyright
    .replace('{year}', currentYear.toString())
    .replace('{siteName}', siteName);

  const variant = settings?.variant || 'columns-4';
  const showBigCta = variant === 'big-cta';

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newsletterEmail) {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
        await fetch(`${apiUrl}/public/newsletter/subscribe`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: newsletterEmail }),
        });
      } catch {
        // ignore network error
      }
      setSubscribed(true);
      setNewsletterEmail('');
    }
  };

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 transition-colors mt-auto">
      {/* Big CTA Banner (if big-cta variant) */}
      {showBigCta && (
        <div className="bg-gradient-to-r from-blue-700 via-indigo-600 to-cyan-600 text-white py-12 px-4 border-b border-white/10">
          <div className="container-custom flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
            <div>
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
                Ready to Accelerate Your Digital Transformation?
              </h3>
              <p className="text-xs sm:text-sm text-blue-100 mt-1 max-w-xl">
                Partner with CITC for enterprise cloud architecture, custom web systems and managed IT excellence.
              </p>
            </div>
            <Link
              href="/contact"
              className="px-6 py-3 bg-white hover:bg-slate-50 text-blue-900 font-bold text-xs rounded-xl shadow-lg transition-all"
            >
              Get Started Today
            </Link>
          </div>
        </div>
      )}

      {/* Main Footer Widget Columns */}
      <div className="container-custom py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10">
          {/* Brand & About Column */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-block">
              {logoUrl ? (
                <img src={logoUrl} alt={siteName} className="h-8 w-auto" />
              ) : (
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black text-base shadow-sm">
                    C
                  </div>
                  <span className="font-bold text-lg text-white">{siteName}</span>
                </div>
              )}
            </Link>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              {settings?.aboutText ||
                'CITC – The Hub of IT Pvt. Ltd. delivers cutting-edge software development, cloud infrastructure, enterprise IT solutions, and digital strategy.'}
            </p>

            {/* Contact details */}
            <div className="space-y-2 pt-2 text-xs text-slate-400">
              {contact?.phones?.[0] && (
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <a href={`tel:${contact.phones[0]}`} className="hover:text-white transition-colors">
                    {contact.phones[0]}
                  </a>
                </div>
              )}
              {contact?.emails?.[0] && (
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <a href={`mailto:${contact.emails[0]}`} className="hover:text-white transition-colors">
                    {contact.emails[0]}
                  </a>
                </div>
              )}
              {contact?.address && (
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                  <span>{contact.address}</span>
                </div>
              )}
            </div>

            {/* Social Icons */}
            {social.length > 0 && (
              <div className="flex items-center gap-2.5 pt-2">
                {social.map((s) => (
                  <a
                    key={s.platform}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-blue-600 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
                    aria-label={s.platform}
                  >
                    <SocialIcon platform={s.platform} className="w-4 h-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Quick Menu Column 1 (Services / Solutions) */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Solutions
            </h4>
            <ul className="space-y-2 text-xs">
              {(menus['footer-1'] || [
                { id: 'f1', label: 'Custom Software', url: '/services/software-development' },
                { id: 'f2', label: 'Cloud Architecture', url: '/services/cloud-solutions' },
                { id: 'f3', label: 'DevOps & CI/CD', url: '/services/devops' },
                { id: 'f4', label: 'Cybersecurity', url: '/services/cybersecurity' },
              ]).map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.url}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Menu Column 2 (Company / About) */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Company
            </h4>
            <ul className="space-y-2 text-xs">
              {(menus['footer-2'] || [
                { id: 'f5', label: 'About Us', url: '/about' },
                { id: 'f6', label: 'Portfolio & Case Studies', url: '/portfolio' },
                { id: 'f7', label: 'Careers & Culture', url: '/careers' },
                { id: 'f8', label: 'Latest Insights', url: '/blog' },
                { id: 'f9', label: 'Contact Us', url: '/contact' },
              ]).map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.url}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter Column */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Stay Informed
            </h4>
            <p className="text-xs text-slate-400">
              Subscribe to the CITC quarterly tech digest on software trends and security.
            </p>

            {subscribed ? (
              <div className="p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Thank you for subscribing!</span>
              </div>
            ) : (
              <form onSubmit={handleNewsletterSubmit} className="space-y-2">
                <div className="relative">
                  <input
                    type="email"
                    required
                    placeholder="Enter business email..."
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Subscribe</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Centre Run-by & Nearby Centres Strip */}
      {(centre?.profile.runBy?.name || (centre?.profile.nearbyCentres?.length ?? 0) > 0) && (
        <div className="border-t border-slate-800/80 py-6 px-4">
          <div className="container-custom grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-400">
            {centre?.profile.runBy?.name && (
              <div>
                <div className="text-white font-semibold mb-1">
                  Run by {centre.profile.runBy.name}
                  {centre.profile.runBy.designation ? ` — ${centre.profile.runBy.designation}` : ''}
                </div>
                {centre.profile.runBy.bio && <p className="text-slate-400">{centre.profile.runBy.bio}</p>}
              </div>
            )}
            {centre?.profile.nearbyCentres && centre.profile.nearbyCentres.length > 0 && (
              <div>
                <div className="text-white font-semibold mb-1">Nearby CITC Centres</div>
                <div className="flex flex-wrap gap-3">
                  {centre.profile.nearbyCentres.map((nc, i) => (
                    <a
                      key={i}
                      href={nc.url}
                      className="text-blue-400 hover:underline"
                    >
                      CITC {nc.name} ({nc.city}){nc.distance ? ` · ${nc.distance}` : ''}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom Legal Bar */}
      <div className="border-t border-slate-800/80 py-6 px-4">
        <div className="container-custom flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>{copyright}</p>

          <div className="flex flex-wrap items-center gap-4">
            {(menus.legal || [
              { id: 'l1', label: 'Privacy Policy', url: '/privacy' },
              { id: 'l2', label: 'Terms of Service', url: '/terms' },
              { id: 'l3', label: 'Cookie Policy', url: '/cookies' },
            ]).map((item) => (
              <Link
                key={item.id}
                href={item.url}
                className="hover:text-slate-300 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

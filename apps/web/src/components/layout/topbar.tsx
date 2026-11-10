'use client';
// apps/web/src/components/layout/topbar.tsx
import React, { useState } from 'react';
import { Phone, Mail, X } from 'lucide-react';
import { SocialIcon } from './social-icons';

interface TopbarProps {
  settings?: {
    enabled?: boolean;
    tickerMessage?: string;
    showPhone?: boolean;
    showEmail?: boolean;
    showSocial?: boolean;
  };
  contact?: {
    phones?: string[];
    emails?: string[];
  };
  social?: Array<{ platform: string; url: string }>;
}

export function Topbar({ settings, contact, social }: TopbarProps) {
  const [dismissed, setDismissed] = useState(false);

  if (settings?.enabled === false || dismissed) return null;

  const phone = contact?.phones?.[0];
  const email = contact?.emails?.[0];
  const ticker = settings?.tickerMessage;

  return (
    <div className="bg-slate-900 text-slate-300 text-xs py-2 px-4 border-b border-slate-800 transition-colors">
      <div className="container-custom flex items-center justify-between gap-4">
        {/* Contact info (Left) */}
        <div className="hidden sm:flex items-center gap-4">
          {settings?.showPhone !== false && phone && (
            <a
              href={`tel:${phone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-blue-400" />
              <span>{phone}</span>
            </a>
          )}
          {settings?.showEmail !== false && email && (
            <a
              href={`mailto:${email}`}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-blue-400" />
              <span>{email}</span>
            </a>
          )}
        </div>

        {/* Announcement ticker (Center) */}
        {ticker && (
          <div className="flex-1 flex items-center justify-center text-center px-2">
            <span className="font-medium text-white truncate max-w-md sm:max-w-xl">
              {ticker}
            </span>
          </div>
        )}

        {/* Social Links & Dismiss button (Right) */}
        <div className="flex items-center gap-3 ml-auto sm:ml-0">
          {settings?.showSocial !== false && social && social.length > 0 && (
            <div className="hidden md:flex items-center gap-2.5">
              {social.slice(0, 4).map((s) => (
                <a
                  key={s.platform}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-400 hover:text-white transition-colors p-0.5"
                  aria-label={s.platform}
                >
                  <SocialIcon platform={s.platform} className="w-3.5 h-3.5" />
                </a>
              ))}
            </div>
          )}

          {ticker && (
            <button
              onClick={() => setDismissed(true)}
              className="text-slate-400 hover:text-white p-0.5 rounded cursor-pointer"
              aria-label="Dismiss announcement"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

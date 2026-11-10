'use client';
// apps/web/src/components/layout/floating-elements.tsx
import React, { useState, useEffect } from 'react';
import { ArrowUp, MessageCircle, Shield, X } from 'lucide-react';

interface FloatingElementsProps {
  settings?: {
    showWhatsapp?: boolean;
    whatsappNumber?: string;
    whatsappMessage?: string;
    showBackToTop?: boolean;
    cookieConsent?: boolean;
  };
}

export function FloatingElements({ settings }: FloatingElementsProps) {
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [cookieConsentDismissed, setCookieConsentDismissed] = useState(true); // default hidden until client checks

  useEffect(() => {
    // Check if cookie consent was already given
    const hasConsent = document.cookie.includes('citc_cookie_consent=');
    if (!hasConsent && settings?.cookieConsent !== false) {
      setCookieConsentDismissed(false);
    }

    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 300);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [settings?.cookieConsent]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const acceptCookies = (level: 'all' | 'essential') => {
    document.cookie = `citc_cookie_consent=${level}; path=/; max-age=31536000; SameSite=Lax`;
    setCookieConsentDismissed(true);
  };

  const whatsappNum = settings?.whatsappNumber || '+919876543210';
  const whatsappMsg = encodeURIComponent(
    settings?.whatsappMessage || 'Hello CITC Team, I would like to inquire about your IT services.',
  );
  const whatsappUrl = `https://wa.me/${whatsappNum.replace(/[^0-9]/g, '')}?text=${whatsappMsg}`;

  return (
    <>
      {/* Floating Action Buttons (Bottom Right) */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-center gap-3">
        {/* Back to Top */}
        {settings?.showBackToTop !== false && showScrollTop && (
          <button
            onClick={scrollToTop}
            className="w-10 h-10 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Back to top"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}

        {/* WhatsApp Chat Button */}
        {settings?.showWhatsapp !== false && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-12 h-12 rounded-full bg-[#25D366] text-white shadow-xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#25D366]"
            aria-label="Chat on WhatsApp"
            title="Chat with CITC on WhatsApp"
          >
            <MessageCircle className="w-6 h-6 fill-current" />
          </a>
        )}
      </div>

      {/* Cookie Consent Banner (Bottom) */}
      {!cookieConsentDismissed && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-5 animate-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-xl shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div className="flex-1 space-y-1">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                Cookie & Privacy Choices
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                We use cookies to enhance performance, maintain your preferences, and analyze site metrics.
              </p>
            </div>
            <button
              onClick={() => acceptCookies('essential')}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
              aria-label="Dismiss cookie notice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 mt-4">
            <button
              onClick={() => acceptCookies('all')}
              className="flex-1 py-1.5 px-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              Accept All
            </button>
            <button
              onClick={() => acceptCookies('essential')}
              className="py-1.5 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              Essential Only
            </button>
          </div>
        </div>
      )}
    </>
  );
}

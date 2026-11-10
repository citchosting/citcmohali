'use client';
// apps/web/src/components/layout/lead-popup.tsx

import React, { useState, useEffect } from 'react';
import type { LeadPopupConfig } from '@citc/shared';
import { CitcForm } from '@/components/forms/citc-form';
import { X, Sparkles, PhoneCall, ShieldCheck } from 'lucide-react';

export function LeadPopup() {
  const [config, setConfig] = useState<LeadPopupConfig | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    async function loadConfig() {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
        const res = await fetch(`${apiUrl}/public/lead-popup`);
        if (res.ok) {
          const json = await res.json();
          const cfg = json.data || json;
          if (cfg?.enabled) {
            setConfig(cfg);
          }
        }
      } catch {
        // ignore
      }
    }
    loadConfig();
  }, []);

  useEffect(() => {
    if (!config || !config.enabled) return;

    // Check dismissal history
    const dismissedSession = sessionStorage.getItem('citc_lead_popup_dismissed');
    if (config.frequency === 'once_session' && dismissedSession) return;

    const dismissedTime = localStorage.getItem('citc_lead_popup_dismissed_time');
    if (config.frequency === 'every_7_days' && dismissedTime) {
      const diffDays = (Date.now() - Number(dismissedTime)) / (1000 * 60 * 60 * 24);
      if (diffDays < 7) return;
    }

    if (config.trigger === 'time') {
      const delayMs = (config.triggerValue || 10) * 1000;
      const timer = setTimeout(() => {
        setOpen(true);
      }, delayMs);
      return () => clearTimeout(timer);
    }

    if (config.trigger === 'exit-intent') {
      const onMouseLeave = (e: MouseEvent) => {
        if (e.clientY <= 10) {
          setOpen(true);
          document.removeEventListener('mouseleave', onMouseLeave);
        }
      };
      document.addEventListener('mouseleave', onMouseLeave);
      return () => document.removeEventListener('mouseleave', onMouseLeave);
    }
  }, [config]);

  function handleDismiss() {
    setOpen(false);
    sessionStorage.setItem('citc_lead_popup_dismissed', 'true');
    localStorage.setItem('citc_lead_popup_dismissed_time', Date.now().toString());
  }

  if (!open || !config) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Close Button */}
        <button
          onClick={handleDismiss}
          className="absolute right-4 top-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center space-y-2 pt-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200/60">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{config.badge || 'Executive Strategy Session'}</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {config.title || 'Accelerate Your Digital Transformation'}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
            {config.subtitle || 'Connect directly with our principal engineering architects for a free technical consultation.'}
          </p>
        </div>

        {/* Embedded Form */}
        <div className="bg-slate-50 p-4 sm:p-6 rounded-2xl border border-slate-200/80">
          <CitcForm
            formKey={config.formKey || 'callback'}
            onSuccess={handleDismiss}
          />
        </div>

        {/* Trust Badges */}
        <div className="flex items-center justify-center gap-4 text-[11px] text-slate-500 font-semibold pt-1">
          <div className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Strict NDA Guarantee</span>
          </div>
          <span>•</span>
          <span>No Spam Ever</span>
        </div>
      </div>
    </div>
  );
}


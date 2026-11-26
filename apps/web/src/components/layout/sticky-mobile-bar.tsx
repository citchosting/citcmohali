'use client';
// apps/web/src/components/layout/sticky-mobile-bar.tsx

import React from 'react';
import { Phone, MessageCircle, CalendarCheck } from 'lucide-react';
import { openCounselling } from './counselling-modal';

export function StickyMobileBar({
  phone,
  whatsapp,
  enabled = true,
}: {
  phone?: string;
  whatsapp?: string;
  enabled?: boolean;
}) {
  if (!enabled) return null;

  const cleanPhone = (phone || '').replace(/\s+/g, '');
  const cleanWa = (whatsapp || phone || '').replace(/\D/g, '');

  return (
    <div className="fixed bottom-0 inset-x-0 z-50 lg:hidden bg-[var(--color-surface)] border-t border-[var(--color-border)] shadow-lg grid grid-cols-3 divide-x divide-[var(--color-border)]">
      <a
        href={cleanPhone ? `tel:${cleanPhone}` : '/contact'}
        className="flex items-center justify-center gap-1.5 py-3 text-xs font-semibold text-[var(--color-text)]"
      >
        <Phone className="w-4 h-4 text-[var(--color-primary)]" />
        <span>Call</span>
      </a>
      <a
        href={cleanWa ? `https://wa.me/${cleanWa}` : '/contact'}
        target={cleanWa ? '_blank' : undefined}
        rel={cleanWa ? 'noopener noreferrer' : undefined}
        className="flex items-center justify-center gap-1.5 py-3 text-xs font-semibold text-emerald-700"
      >
        <MessageCircle className="w-4 h-4" />
        <span>WhatsApp</span>
      </a>
      <button
        type="button"
        onClick={() => openCounselling({ source: 'sticky-bar' })}
        className="flex items-center justify-center gap-1.5 py-3 text-xs font-bold bg-[var(--color-primary)] text-white"
      >
        <CalendarCheck className="w-4 h-4" />
        <span>Book</span>
      </button>
    </div>
  );
}


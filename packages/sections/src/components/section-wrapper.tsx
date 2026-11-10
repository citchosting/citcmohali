// packages/sections/src/components/section-wrapper.tsx
import React, { type ReactNode } from 'react';
import type { SectionSettings } from '@citc/shared';

interface SectionWrapperProps {
  settings?: SectionSettings;
  children: ReactNode;
}

export function SectionHeading({
  heading,
  align = 'left',
}: {
  heading?: { eyebrow?: string; title?: string; subtitle?: string; align?: 'left' | 'center' };
  align?: 'left' | 'center';
}) {
  if (!heading || (!heading.title && !heading.eyebrow)) return null;

  const isCenter = (heading.align || align) === 'center';

  return (
    <div className={`mb-12 ${isCenter ? 'text-center max-w-3xl mx-auto' : 'max-w-2xl'}`}>
      {heading.eyebrow && (
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-[var(--color-primary-subtle,#eff6ff)] text-[var(--color-primary,#2563eb)] mb-3">
          {heading.eyebrow}
        </div>
      )}
      {heading.title && (
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text,var(--color-foreground,#0f172a))] mb-4">
          {heading.title}
        </h2>
      )}
      {heading.subtitle && (
        <p className="text-sm sm:text-base text-[var(--color-text-muted,var(--color-muted-foreground,#64748b))] leading-relaxed">
          {heading.subtitle}
        </p>
      )}
    </div>
  );
}

export function SectionWrapper({ settings, children }: SectionWrapperProps) {
  const s = settings || {};

  // 1. Padding Top & Bottom mapping
  const padTopMap: Record<string, string> = {
    none: 'pt-0',
    sm: 'pt-8 sm:pt-12',
    md: 'pt-16 sm:pt-20',
    lg: 'pt-24 sm:pt-32',
    xl: 'pt-32 sm:pt-40',
  };
  const padBottomMap: Record<string, string> = {
    none: 'pb-0',
    sm: 'pb-8 sm:pb-12',
    md: 'pb-16 sm:pb-20',
    lg: 'pb-24 sm:pb-32',
    xl: 'pb-32 sm:pb-40',
  };

  const pt = padTopMap[s.paddingTop || 'md'] || 'pt-16 sm:pt-20';
  const pb = padBottomMap[s.paddingBottom || 'md'] || 'pb-16 sm:pb-20';

  // 2. Responsive Visibility classes
  const visibilityClasses: string[] = [];
  if (s.visibility) {
    if (!s.visibility.mobile) visibilityClasses.push('max-sm:hidden');
    if (!s.visibility.tablet) visibilityClasses.push('sm:max-lg:hidden');
    if (!s.visibility.desktop) visibilityClasses.push('lg:hidden');
  }

  // 3. Container Width mapping
  const widthClass =
    s.width === 'full'
      ? 'w-full'
      : s.width === 'wide'
      ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'
      : 'container mx-auto px-4 sm:px-6 lg:px-8';

  // 4. Background styling
  const bg = s.background;
  let bgClass = 'bg-[var(--color-background,#ffffff)]';
  const bgStyle: React.CSSProperties = {};

  if (bg) {
    if (bg.type === 'color' && bg.colorToken) {
      if (bg.colorToken.startsWith('#') || bg.colorToken.startsWith('rgb')) {
        bgStyle.backgroundColor = bg.colorToken;
        bgClass = '';
      } else {
        bgClass = `bg-[var(--color-${bg.colorToken},var(--color-background,#ffffff))]`;
      }
    } else if (bg.type === 'gradient') {
      bgClass = 'bg-gradient-to-br from-[var(--color-surface,#f8fafc)] via-[var(--color-background,#ffffff)] to-[var(--color-surface-alt,#f1f5f9)]';
    } else if (bg.type === 'image' && bg.imageUrl) {
      bgStyle.backgroundImage = `url("${bg.imageUrl}")`;
      bgStyle.backgroundSize = 'cover';
      bgStyle.backgroundPosition = 'center';
    }
  }

  return (
    <section
      id={s.anchorId}
      className={`relative overflow-hidden ${pt} ${pb} ${bgClass} ${visibilityClasses.join(' ')} ${s.cssClass || ''}`}
      style={bgStyle}
    >
      {/* Background Image Overlay if image background */}
      {bg?.type === 'image' && bg.overlayOpacity !== undefined && (
        <div
          className="absolute inset-0 bg-black pointer-events-none"
          style={{ opacity: bg.overlayOpacity }}
        />
      )}

      {/* Pattern decoration */}
      {bg?.pattern === 'grid' && (
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8882_1px,transparent_1px),linear-gradient(to_bottom,#8882_1px,transparent_1px)] bg-[size:32px_32px] opacity-25 pointer-events-none" />
      )}

      <div className={`relative z-10 ${widthClass}`}>
        <SectionHeading heading={s.heading} align={s.align} />
        {children}
      </div>
    </section>
  );
}


// packages/sections/src/components/hero.tsx
import React from 'react';
import type { SectionInstance } from '@citc/shared';
import { SectionWrapper } from './section-wrapper.js';
import { CounsellingForm, type CounsellingCourseOption } from './counselling-form.js';

interface HeroContent {
  eyebrow?: string;
  title?: string;
  highlightWord?: string;
  subtitle?: string;
  primaryCta?: { label: string; url: string; target?: string };
  secondaryCta?: { label: string; url: string; target?: string };
  imageUrl?: string;
  badgeText?: string;
  stats?: Array<{ label: string; value: string }>;
}

export function HeroSection({ section }: { section: SectionInstance<HeroContent> }) {
  const { content, variant, settings } = section;
  const isCentered = variant === 'centered';
  const isSplitRight = variant === 'split-right';

  const primaryCta = content.primaryCta || (content as any).ctaPrimary;
  const secondaryCta = content.secondaryCta || (content as any).ctaSecondary;

  const parts = content.highlightWord && content.title
    ? content.title.split(content.highlightWord)
    : [content.title || 'Architecting High-Impact Digital Platforms'];

  return (
    <SectionWrapper settings={settings}>
      <div
        className={`flex flex-col ${
          isCentered
            ? 'items-center text-center max-w-4xl mx-auto'
            : isSplitRight
            ? 'lg:flex-row-reverse items-center justify-between gap-12 lg:gap-16'
            : 'lg:flex-row items-center justify-between gap-12 lg:gap-16'
        }`}
      >
        {/* Text Content Column */}
        <div className={`space-y-6 ${isCentered ? 'w-full' : 'lg:w-1/2'}`}>
          {content.eyebrow && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-[var(--color-primary-subtle)] text-[var(--color-primary)] border border-[var(--color-border)]">
              <span>{content.eyebrow}</span>
            </div>
          )}

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[var(--color-text)] leading-[1.12]">
            {parts[0]}
            {content.highlightWord && (
              <span className="text-[var(--color-primary)] bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)] bg-clip-text text-transparent">
                {content.highlightWord}
              </span>
            )}
            {parts[1] || ''}
          </h1>

          {content.subtitle && (
            <p className="text-base sm:text-lg text-[var(--color-text-muted)] max-w-xl leading-relaxed">
              {content.subtitle}
            </p>
          )}

          {/* Action CTAs */}
          {(primaryCta || secondaryCta) && (
            <div
              className={`flex flex-col sm:flex-row items-center gap-4 pt-2 ${
                isCentered ? 'justify-center' : ''
              }`}
            >
              {primaryCta && (
                <a
                  href={primaryCta.url || '/contact'}
                  target={primaryCta.target || '_self'}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-sm bg-[var(--color-primary)] text-[var(--color-primary-contrast)] shadow-[var(--shadow-md)] hover:opacity-95 transition-all text-center"
                >
                  {primaryCta.label || 'Get in Touch'}
                </a>
              )}
              {secondaryCta && (
                <a
                  href={secondaryCta.url || '/services'}
                  target={secondaryCta.target || '_self'}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-[var(--radius-button)] font-semibold text-sm bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] transition-all text-center"
                >
                  {secondaryCta.label || 'Explore Capabilities'}
                </a>
              )}
            </div>
          )}

          {/* Trust Badges */}
          {content.badgeText && (
            <p className="text-xs text-[var(--color-text-muted)] font-medium pt-2">
              🔒 {content.badgeText}
            </p>
          )}

          {/* Inline Hero Stats */}
          {content.stats && content.stats.length > 0 && (
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[var(--color-border)]">
              {content.stats.map((st, i) => (
                <div key={i}>
                  <p className="text-2xl sm:text-3xl font-extrabold text-[var(--color-primary)]">
                    {st.value}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{st.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Media or Counselling Form Column if not centered */}
        {!isCentered && (
          <div className="lg:w-1/2 w-full relative">
            {variant === 'with-counselling-form' ? (
              <CounsellingForm
                variant="inline"
                source="hero"
                courses={((section.resolvedData as { courses?: CounsellingCourseOption[] } | undefined)?.courses) || []}
              />
            ) : (
            <div className="relative rounded-[var(--radius-card)] overflow-hidden shadow-[var(--shadow-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] aspect-4/3 flex items-center justify-center">
              {content.imageUrl ? (
                <img
                  src={content.imageUrl}
                  alt={content.title || 'Hero visual'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="p-8 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-2xl mx-auto mb-4">
                    ⚡
                  </div>
                  <p className="font-semibold text-slate-800">Enterprise High-Scale Systems</p>
                  <p className="text-xs text-slate-500 mt-1">Cloud Native • Distributed • Zero-Trust</p>
                </div>
              )}
            </div>
            )}
          </div>
        )}
      </div>
    </SectionWrapper>
  );
}


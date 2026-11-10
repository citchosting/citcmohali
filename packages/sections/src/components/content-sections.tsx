'use client';
// packages/sections/src/components/content-sections.tsx
import React, { useState } from 'react';
import type { SectionInstance } from '@citc/shared';
import { SectionWrapper } from './section-wrapper.js';

// Section contents are schema-validated at runtime via Zod SectionSettingsSchema
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SectionContent = Record<string, any>;
import {
  Code,
  Cloud,
  Shield,
  CheckCircle,
  Activity,
  Users,
  Globe,
  Code2,
  Lock,
  Gauge,
  ArrowRight,
  ChevronDown,
  Star,
  Layers,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Code,
  Cloud,
  Shield,
  CheckCircle,
  Activity,
  Users,
  Globe,
  Code2,
  Lock,
  Gauge,
  Layers,
};

// 1. LOGO STRIP
export function LogoStripSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const logos = section.resolvedData || content.logos || [];

  return (
    <SectionWrapper settings={settings}>
      {content.headline && (
        <p className="text-center text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted,#64748b)] mb-8">
          {content.headline}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-12 opacity-80 hover:opacity-100 transition-opacity">
        {logos.map((logo: SectionContent, idx: number) => (
          <div
            key={idx}
            className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--color-text-muted,#64748b)] grayscale hover:grayscale-0 transition-all cursor-pointer"
          >
            {logo.logoUrl ? (
              <img src={logo.logoUrl} alt={logo.name} className="h-7 w-auto object-contain" />
            ) : (
              <span className="tracking-wide">{logo.name}</span>
            )}
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

// 2. SERVICES GRID
export function ServicesGridSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const services = section.resolvedData || content.items || [];
  const cols = content.columns === 2 ? 'grid-cols-1 md:grid-cols-2' : content.columns === 4 ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 md:grid-cols-3';

  return (
    <SectionWrapper settings={settings}>
      <div className={`grid ${cols} gap-8`}>
        {services.map((item: SectionContent, idx: number) => {
          const IconComponent = ICON_MAP[item.icon] || Code;
          return (
            <div
              key={item.id || idx}
              className="p-8 rounded-[var(--radius-card,12px)] bg-[var(--color-surface,#f8fafc)] border border-[var(--color-border,#e2e8f0)] shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)] transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="w-12 h-12 rounded-[var(--radius-md,8px)] bg-[var(--color-primary-subtle,#eff6ff)] text-[var(--color-primary,#2563eb)] flex items-center justify-center font-bold text-xl mb-6 group-hover:scale-105 transition-transform">
                  <IconComponent className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-[var(--color-text,#0f172a)] mb-3">
                  {item.title}
                </h3>
                {content.showExcerpt !== false && item.excerpt && (
                  <p className="text-sm text-[var(--color-text-muted,#64748b)] leading-relaxed mb-6">
                    {item.excerpt}
                  </p>
                )}
              </div>

              {item.url && (
                <a
                  href={item.url}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary,#2563eb)] group-hover:gap-2.5 transition-all pt-2"
                >
                  <span>Learn more</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

// 3. ABOUT INTRO
export function AboutIntroSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, variant, settings } = section;
  const isImageLeft = variant === 'image-left';

  return (
    <SectionWrapper settings={settings}>
      <div
        className={`flex flex-col ${
          isImageLeft ? 'lg:flex-row-reverse' : 'lg:flex-row'
        } items-center justify-between gap-12 lg:gap-16`}
      >
        <div className="lg:w-1/2 space-y-6">
          {content.eyebrow && (
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary,#2563eb)]">
              {content.eyebrow}
            </span>
          )}
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text,#0f172a)] leading-tight">
            {content.title}
          </h2>
          <p className="text-base text-[var(--color-text-muted,#64748b)] leading-relaxed">
            {content.text}
          </p>

          {content.bullets && (
            <ul className="space-y-3 pt-2">
              {content.bullets.map((b: string, i: number) => (
                <li key={i} className="flex items-start gap-3 text-sm text-[var(--color-text,#334155)]">
                  <CheckCircle className="w-4 h-4 text-[var(--color-primary,#2563eb)] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}

          {content.ctaUrl && (
            <div className="pt-4">
              <a
                href={content.ctaUrl}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button,8px)] font-semibold text-xs bg-[var(--color-primary,#2563eb)] text-white shadow-sm hover:opacity-95 transition-all"
              >
                <span>{content.ctaLabel || 'Learn More'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>

        <div className="lg:w-1/2 w-full relative">
          <div className="rounded-[var(--radius-card,16px)] overflow-hidden shadow-[var(--shadow-md)] border border-[var(--color-border,#e2e8f0)] bg-slate-100 aspect-4/3 relative">
            {content.imageUrl ? (
              <img src={content.imageUrl} alt={content.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400 font-semibold text-sm">
                Office & Engineering Labs
              </div>
            )}

            {content.badgeNumber && (
              <div className="absolute bottom-6 left-6 p-4 rounded-xl bg-white shadow-xl border border-slate-100 max-w-xs flex items-center gap-3">
                <span className="text-3xl font-extrabold text-[var(--color-primary,#2563eb)]">
                  {content.badgeNumber}
                </span>
                <span className="text-xs font-semibold text-slate-700 leading-tight">
                  {content.badgeLabel}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}

// 4. STATS
export function StatsSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const items = content.items || [];

  return (
    <SectionWrapper settings={settings}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {items.map((st: SectionContent, i: number) => {
          const Icon = ICON_MAP[st.icon] || CheckCircle;
          return (
            <div
              key={i}
              className="p-6 rounded-[var(--radius-card,12px)] bg-[var(--color-surface,#f8fafc)] border border-[var(--color-border,#e2e8f0)] text-center space-y-2 shadow-[var(--shadow-sm)]"
            >
              <Icon className="w-5 h-5 mx-auto text-[var(--color-primary,#2563eb)] mb-2" />
              <p className="text-3xl sm:text-4xl font-extrabold text-[var(--color-primary,#2563eb)] tracking-tight">
                {st.value}
              </p>
              <p className="text-xs sm:text-sm font-medium text-[var(--color-text-muted,#64748b)]">
                {st.label}
              </p>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

// 5. FEATURES / WHY CHOOSE US
export function FeaturesSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const items = content.items || [];

  return (
    <SectionWrapper settings={settings}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {items.map((item: SectionContent, i: number) => {
          const Icon = ICON_MAP[item.icon] || Code2;
          return (
            <div
              key={i}
              className="p-8 rounded-[var(--radius-card,12px)] bg-[var(--color-surface,#f8fafc)] border border-[var(--color-border,#e2e8f0)] shadow-[var(--shadow-sm)] space-y-4"
            >
              <div className="w-10 h-10 rounded-lg bg-[var(--color-primary-subtle,#eff6ff)] text-[var(--color-primary,#2563eb)] flex items-center justify-center font-bold">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[var(--color-text,var(--color-foreground,#0f172a))]">{item.title}</h3>
              <p className="text-xs sm:text-sm text-[var(--color-text-muted,var(--color-muted-foreground,#64748b))] leading-relaxed">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

// 6. PROCESS
export function ProcessSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const steps = content.steps || [];

  return (
    <SectionWrapper settings={settings}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {steps.map((st: SectionContent, i: number) => (
          <div
            key={i}
            className="p-6 rounded-[var(--radius-card,12px)] bg-[var(--color-surface,#f8fafc)] border border-[var(--color-border,#e2e8f0)] space-y-3 relative overflow-hidden"
          >
            <span className="text-4xl font-black text-[var(--color-primary-subtle,#dbeafe)] select-none">
              {st.number}
            </span>
            <h4 className="text-base font-bold text-[var(--color-text,#0f172a)]">{st.title}</h4>
            <p className="text-xs text-[var(--color-text-muted,#64748b)] leading-relaxed">{st.text}</p>
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

// 7. INDUSTRIES
export function IndustriesSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const items = section.resolvedData || content.items || [];

  return (
    <SectionWrapper settings={settings}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {items.map((ind: SectionContent, i: number) => (
          <a
            key={i}
            href={ind.url || `/industries/${ind.slug || ''}`}
            className="p-6 rounded-[var(--radius-card,12px)] bg-[var(--color-surface,#f8fafc)] border border-[var(--color-border,#e2e8f0)] hover:border-[var(--color-primary,#2563eb)] hover:shadow-md transition-all group block space-y-3"
          >
            <div className="w-10 h-10 rounded-lg bg-[var(--color-primary-subtle,#eff6ff)] text-[var(--color-primary,#2563eb)] flex items-center justify-center font-bold">
              <Globe className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[var(--color-text,#0f172a)] group-hover:text-[var(--color-primary,#2563eb)] transition-colors">
              {ind.title}
            </h3>
            <p className="text-xs text-[var(--color-text-muted,#64748b)] leading-relaxed line-clamp-3">
              {ind.excerpt}
            </p>
          </a>
        ))}
      </div>
    </SectionWrapper>
  );
}

// 8. PORTFOLIO / CASE STUDIES
export function PortfolioSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const projects = section.resolvedData || content.items || [];

  return (
    <SectionWrapper settings={settings}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {projects.map((p: SectionContent, i: number) => (
          <a
            key={i}
            href={p.url || `/projects/${p.slug || ''}`}
            className="group rounded-[var(--radius-card,12px)] overflow-hidden border border-[var(--color-border,#e2e8f0)] bg-[var(--color-surface,#f8fafc)] shadow-sm hover:shadow-md transition-all flex flex-col"
          >
            <div className="aspect-16/10 bg-slate-200 overflow-hidden relative">
              {p.coverUrl ? (
                <img
                  src={p.coverUrl}
                  alt={p.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-semibold">
                  Project Case Visual
                </div>
              )}
              {p.metric && (
                <div className="absolute bottom-3 left-3 px-3 py-1 rounded-md bg-blue-600/90 text-white text-[11px] font-bold backdrop-blur-sm">
                  {p.metric}
                </div>
              )}
            </div>

            <div className="p-6 flex-1 flex flex-col justify-between space-y-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-primary,#2563eb)]">
                  {p.client || 'Enterprise Client'}
                </p>
                <h3 className="text-lg font-bold text-[var(--color-text,#0f172a)] group-hover:text-[var(--color-primary,#2563eb)] transition-colors line-clamp-2">
                  {p.title}
                </h3>
              </div>
              <span className="text-xs font-semibold text-[var(--color-primary,#2563eb)] inline-flex items-center gap-1 pt-2">
                <span>View Case Study</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </a>
        ))}
      </div>
    </SectionWrapper>
  );
}

// 9. TECH STACK
export function TechStackSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const categories = content.categories || [];
  const [activeTab, setActiveTab] = useState(0);

  return (
    <SectionWrapper settings={settings}>
      {categories.length > 0 && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {categories.map((cat: SectionContent, idx: number) => (
              <button
                key={idx}
                onClick={() => setActiveTab(idx)}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  activeTab === idx
                    ? 'bg-[var(--color-primary,#2563eb)] text-white shadow-sm'
                    : 'bg-[var(--color-surface,#f8fafc)] text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 max-w-3xl mx-auto">
            {categories[activeTab]?.items?.map((tech: string, i: number) => (
              <span
                key={i}
                className="px-4 py-2 rounded-lg bg-[var(--color-surface,#f8fafc)] border border-[var(--color-border,#e2e8f0)] text-xs font-semibold text-[var(--color-text,#0f172a)] shadow-xs"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      )}
    </SectionWrapper>
  );
}

// 10. TESTIMONIALS
export function TestimonialsSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const items = section.resolvedData || content.items || [];

  return (
    <SectionWrapper settings={settings}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {items.map((t: SectionContent, i: number) => (
          <div
            key={i}
            className="p-8 rounded-[var(--radius-card,12px)] bg-[var(--color-surface,#f8fafc)] border border-[var(--color-border,#e2e8f0)] shadow-[var(--shadow-sm)] flex flex-col justify-between space-y-6"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-1 text-amber-500">
                {[...Array(t.rating || 5)].map((_, idx) => (
                  <Star key={idx} className="w-4 h-4 fill-amber-500" />
                ))}
              </div>
              <p className="text-xs sm:text-sm text-[var(--color-text,#334155)] leading-relaxed italic">
                "{t.quote}"
              </p>
            </div>

            <div>
              <p className="text-sm font-bold text-[var(--color-text,#0f172a)]">{t.name}</p>
              <p className="text-xs text-[var(--color-text-muted,#64748b)]">{t.designation}</p>
            </div>
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

// 11. TEAM
export function TeamSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const members = section.resolvedData || content.items || [];

  return (
    <SectionWrapper settings={settings}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {members.map((m: SectionContent, i: number) => (
          <div
            key={i}
            className="rounded-[var(--radius-card,12px)] overflow-hidden border border-[var(--color-border,#e2e8f0)] bg-[var(--color-surface,#f8fafc)] shadow-sm space-y-4 pb-6"
          >
            <div className="aspect-square bg-slate-200 overflow-hidden">
              {m.photoUrl ? (
                <img src={m.photoUrl} alt={m.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 font-bold text-2xl">
                  {m.name?.[0] || 'T'}
                </div>
              )}
            </div>
            <div className="px-6 space-y-1">
              <h4 className="text-base font-bold text-[var(--color-text,#0f172a)]">{m.name}</h4>
              <p className="text-xs text-[var(--color-primary,#2563eb)] font-semibold">
                {m.designation}
              </p>
              {m.bio && (
                <p className="text-xs text-[var(--color-text-muted,#64748b)] pt-1 line-clamp-2">
                  {m.bio}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

// 12. PRICING
export function PricingSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const plans = section.resolvedData || content.items || [];

  return (
    <SectionWrapper settings={settings}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {plans.map((p: SectionContent, i: number) => (
          <div
            key={i}
            className={`p-8 rounded-[var(--radius-card,16px)] bg-[var(--color-surface,#f8fafc)] border flex flex-col justify-between ${
              p.highlighted
                ? 'border-[var(--color-primary,#2563eb)] ring-2 ring-[var(--color-primary,#2563eb)]/20 shadow-[var(--shadow-lg)]'
                : 'border-[var(--color-border,#e2e8f0)] shadow-[var(--shadow-sm)]'
            }`}
          >
            <div className="space-y-4">
              {p.highlighted && (
                <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-[var(--color-primary-subtle,#eff6ff)] text-[var(--color-primary,#2563eb)] uppercase tracking-wider">
                  Recommended Model
                </span>
              )}
              <h3 className="text-xl font-bold text-[var(--color-text,#0f172a)]">{p.name}</h3>
              <p className="text-3xl font-extrabold text-[var(--color-primary,#2563eb)]">{p.price}</p>
              <p className="text-xs text-[var(--color-text-muted,#64748b)]">{p.description}</p>

              {p.features && (
                <ul className="space-y-2.5 pt-4 border-t border-[var(--color-border,#e2e8f0)] text-xs text-slate-700">
                  {p.features.map((f: string, fi: number) => (
                    <li key={fi} className="flex items-center gap-2">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-8">
              <a
                href={p.ctaUrl || '/contact'}
                className={`w-full py-3 rounded-[var(--radius-button,8px)] text-xs font-semibold text-center block transition-all ${
                  p.highlighted
                    ? 'bg-[var(--color-primary,#2563eb)] text-white shadow-md hover:opacity-95'
                    : 'bg-white border border-slate-300 text-slate-800 hover:bg-slate-50'
                }`}
              >
                {p.ctaLabel || 'Inquire Now'}
              </a>
            </div>
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

// 13. CTA BANNER
export function CtaBannerSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;

  return (
    <SectionWrapper settings={settings}>
      <div className="p-8 sm:p-14 rounded-[var(--radius-card,20px)] bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white shadow-xl text-center max-w-4xl mx-auto space-y-6">
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
          {content.title}
        </h2>
        {content.text && (
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
            {content.text}
          </p>
        )}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
          {content.primaryButton && (
            <a
              href={content.primaryButton.url || '/contact'}
              className="w-full sm:w-auto px-7 py-3 rounded-[var(--radius-button,8px)] font-bold text-xs bg-white text-slate-900 hover:bg-slate-100 shadow-md transition-all text-center"
            >
              {content.primaryButton.label}
            </a>
          )}
          {content.secondaryButton && (
            <a
              href={content.secondaryButton.url || '/projects'}
              className="w-full sm:w-auto px-7 py-3 rounded-[var(--radius-button,8px)] font-bold text-xs bg-slate-800/80 hover:bg-slate-800 text-white border border-slate-700 transition-all text-center"
            >
              {content.secondaryButton.label}
            </a>
          )}
        </div>
      </div>
    </SectionWrapper>
  );
}

// 14. BLOG LATEST
export function BlogLatestSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const posts = section.resolvedData || content.items || [];

  return (
    <SectionWrapper settings={settings}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {posts.map((post: SectionContent, i: number) => (
          <a
            key={i}
            href={post.url || `/posts/${post.slug || ''}`}
            className="p-6 rounded-[var(--radius-card,12px)] bg-[var(--color-surface,#f8fafc)] border border-[var(--color-border,#e2e8f0)] shadow-sm hover:shadow-md transition-all group block space-y-3"
          >
            <div className="flex items-center justify-between text-[11px] text-[var(--color-text-muted,#64748b)]">
              <span className="font-bold text-[var(--color-primary,#2563eb)]">
                {post.category || 'Engineering'}
              </span>
              <span>{post.readTime || '5 min'}</span>
            </div>
            <h3 className="text-base font-bold text-[var(--color-text,#0f172a)] group-hover:text-[var(--color-primary,#2563eb)] transition-colors line-clamp-2">
              {post.title}
            </h3>
            <p className="text-xs text-[var(--color-text-muted,#64748b)] leading-relaxed line-clamp-3">
              {post.excerpt}
            </p>
          </a>
        ))}
      </div>
    </SectionWrapper>
  );
}

// 15. FAQ ACCORDION
export function FaqSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const items = section.resolvedData || content.items || [];
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <SectionWrapper settings={settings}>
      <div className="max-w-3xl mx-auto space-y-4">
        {items.map((item: SectionContent, i: number) => {
          const isOpen = openIdx === i;
          return (
            <div
              key={i}
              className="rounded-[var(--radius-card,12px)] border border-[var(--color-border,#e2e8f0)] bg-[var(--color-surface,#f8fafc)] overflow-hidden"
            >
              <button
                onClick={() => setOpenIdx(isOpen ? null : i)}
                className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-sm text-[var(--color-text,#0f172a)] cursor-pointer"
              >
                <span>{item.question}</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform ${
                    isOpen ? 'rotate-180 text-[var(--color-primary,#2563eb)]' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-5 pt-0 text-xs text-[var(--color-text-muted,#64748b)] leading-relaxed border-t border-slate-100/60 pt-3">
                  {typeof item.answer === 'string'
                    ? item.answer
                    : item.answer?.text || JSON.stringify(item.answer)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

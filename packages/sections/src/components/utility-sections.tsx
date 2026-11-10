'use client';
// packages/sections/src/components/utility-sections.tsx
import React, { useState } from 'react';
import type { SectionInstance } from '@citc/shared';
import { SectionWrapper } from './section-wrapper.js';
import {
  Award,
  Mail,
  Briefcase,
  Play,
  CheckCircle2,
} from 'lucide-react';

// Section contents are schema-validated at runtime via Zod SectionSettingsSchema
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SectionContent = Record<string, any>;

// 1. TIMELINE
export function TimelineSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const items = content.items || [];

  return (
    <SectionWrapper settings={settings}>
      <div className="max-w-3xl mx-auto space-y-8 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-blue-200">
        {items.map((it: SectionContent, i: number) => (
          <div key={i} className="relative flex items-start gap-6 pl-10">
            <div className="absolute left-1.5 top-1.5 w-4 h-4 rounded-full bg-blue-600 ring-4 ring-blue-100" />
            <div className="space-y-1">
              <span className="text-xs font-bold text-blue-600">{it.year}</span>
              <h4 className="text-base font-bold text-[var(--color-text,#0f172a)]">{it.title}</h4>
              <p className="text-xs text-[var(--color-text-muted,#64748b)] leading-relaxed">{it.text}</p>
            </div>
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

// 2. TABS
export function TabsSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const tabs = content.tabs || [];
  const [active, setActive] = useState(0);

  return (
    <SectionWrapper settings={settings}>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-center gap-2 border-b border-slate-200 pb-3">
          {tabs.map((tab: SectionContent, idx: number) => (
            <button
              key={idx}
              onClick={() => setActive(idx)}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                active === idx
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {tabs[active] && (
          <div className="p-8 rounded-[var(--radius-card,12px)] bg-[var(--color-surface,#f8fafc)] border border-[var(--color-border,#e2e8f0)] space-y-3">
            <h3 className="text-xl font-bold text-[var(--color-text,#0f172a)]">{tabs[active].title}</h3>
            <p className="text-sm text-[var(--color-text-muted,#64748b)] leading-relaxed">
              {tabs[active].text}
            </p>
          </div>
        )}
      </div>
    </SectionWrapper>
  );
}

// 3. GALLERY
export function GallerySection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const images = content.images || [];

  return (
    <SectionWrapper settings={settings}>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        {images.map((img: SectionContent, i: number) => (
          <div
            key={i}
            className="rounded-[var(--radius-card,12px)] overflow-hidden border border-slate-200 shadow-sm aspect-4/3 relative group"
          >
            <img src={img.url} alt={img.caption || 'Gallery'} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
            {img.caption && (
              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 to-transparent text-white text-xs font-medium">
                {img.caption}
              </div>
            )}
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

// 4. VIDEO
export function VideoSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;

  return (
    <SectionWrapper settings={settings}>
      <div className="max-w-4xl mx-auto rounded-[var(--radius-card,16px)] overflow-hidden shadow-lg border border-slate-200 aspect-16/9 bg-slate-900 relative flex items-center justify-center">
        {content.posterUrl && (
          <img src={content.posterUrl} alt="Video poster" className="absolute inset-0 w-full h-full object-cover opacity-60" />
        )}
        <a
          href={content.videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="relative z-10 w-16 h-16 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xl hover:scale-110 transition-transform"
        >
          <Play className="w-6 h-6 ml-1 fill-white" />
        </a>
      </div>
    </SectionWrapper>
  );
}

// 5. AWARDS
export function AwardsSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const items = section.resolvedData || content.items || [];

  return (
    <SectionWrapper settings={settings}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {items.map((aw: SectionContent, i: number) => (
          <div
            key={i}
            className="p-6 rounded-[var(--radius-card,12px)] bg-[var(--color-surface,#f8fafc)] border border-slate-200 text-center space-y-2"
          >
            <Award className="w-8 h-8 text-amber-500 mx-auto mb-2" />
            <h4 className="font-bold text-sm text-slate-900">{aw.title}</h4>
            <p className="text-xs text-slate-500">{aw.issuer} • {aw.year}</p>
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

// 6. CONTACT FORM & INFO
export function ContactSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const [submitted, setSubmitted] = useState(false);

  return (
    <SectionWrapper settings={settings}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start max-w-5xl mx-auto">
        <div className="lg:col-span-7 bg-[var(--color-surface,#f8fafc)] p-8 rounded-[var(--radius-card,16px)] border border-slate-200 shadow-sm">
          {submitted ? (
            <div className="py-12 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h3 className="text-lg font-bold text-slate-900">Message Received!</h3>
              <p className="text-xs text-slate-500">
                A member of our technical architecture team will get back to you shortly.
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSubmitted(true);
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Marcus Vance"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Business Email</label>
                  <input
                    type="email"
                    required
                    placeholder="marcus@company.com"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Company / Organization</label>
                <input
                  type="text"
                  placeholder="Nordic Financial Corp"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Project Scope & Requirements</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Briefly describe your cloud migration, engineering needs, or target timeline..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-6 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-lg shadow-sm transition-all cursor-pointer"
              >
                {content.buttonText || 'Submit Inquiry'}
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2">
            <h4 className="text-base font-bold text-slate-900">Headquarters</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              CITC – The Hub of IT Pvt. Ltd.<br />
              Plot No. 12, IT Park, Chandigarh, India
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="text-base font-bold text-slate-900">Direct Contacts</h4>
            <p className="text-xs text-slate-500">
              Email: info@citc.in<br />
              Phone: +91 172 1234567<br />
              WhatsApp: +91 98765 43210
            </p>
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}

// 7. MAP
export function MapSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;

  return (
    <SectionWrapper settings={settings}>
      <div className="rounded-[var(--radius-card,16px)] overflow-hidden border border-slate-200 aspect-21/9 shadow-sm">
        <iframe
          src={content.embedUrl || 'https://maps.google.com/maps?q=Chandigarh+IT+Park&t=&z=13&ie=UTF8&iwloc=&output=embed'}
          className="w-full h-full border-none"
          title="CITC Location Map"
        />
      </div>
    </SectionWrapper>
  );
}

// 8. NEWSLETTER
export function NewsletterSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const [done, setDone] = useState(false);

  return (
    <SectionWrapper settings={settings}>
      <div className="p-8 sm:p-12 rounded-[var(--radius-card,16px)] bg-blue-50 border border-blue-200 text-center max-w-2xl mx-auto space-y-4">
        <Mail className="w-8 h-8 text-blue-600 mx-auto" />
        <h3 className="text-2xl font-bold text-slate-900">{content.title}</h3>
        <p className="text-xs text-slate-600">{content.subtitle}</p>

        {done ? (
          <p className="text-xs font-bold text-emerald-600 pt-2">Thank you for subscribing!</p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setDone(true);
            }}
            className="flex gap-2 max-w-md mx-auto pt-2"
          >
            <input
              type="email"
              required
              placeholder="Enter enterprise email..."
              className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-lg transition-colors"
            >
              {content.buttonText || 'Subscribe'}
            </button>
          </form>
        )}
      </div>
    </SectionWrapper>
  );
}

// 9. CAREERS LIST
export function CareersListSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;
  const jobs = section.resolvedData || content.items || [];

  return (
    <SectionWrapper settings={settings}>
      <div className="max-w-4xl mx-auto space-y-4">
        {jobs.map((job: SectionContent, i: number) => (
          <div
            key={i}
            className="p-6 rounded-[var(--radius-card,12px)] bg-[var(--color-surface,#f8fafc)] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
          >
            <div className="space-y-1">
              <h4 className="text-base font-bold text-slate-900">{job.title}</h4>
              <p className="text-xs text-slate-500">
                {job.department} • {job.location} • {job.type}
              </p>
            </div>
            <a
              href={job.url || `/careers/${job.slug || ''}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs whitespace-nowrap"
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Apply Now</span>
            </a>
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

// 10. RICH TEXT
export function RichTextSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, variant, settings } = section;
  const maxWidth = variant === 'narrow' ? 'max-w-3xl' : 'max-w-5xl';

  return (
    <SectionWrapper settings={settings}>
      <div
        className={`${maxWidth} mx-auto prose dark:prose-invert text-sm text-[var(--color-text,#334155)] leading-relaxed space-y-4`}
        dangerouslySetInnerHTML={{ __html: content.html || '' }}
      />
    </SectionWrapper>
  );
}

// 11. IMAGE TEXT
export function ImageTextSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, variant, settings } = section;
  const isImageRight = variant === 'right';

  return (
    <SectionWrapper settings={settings}>
      <div
        className={`flex flex-col ${
          isImageRight ? 'lg:flex-row' : 'lg:flex-row-reverse'
        } items-center justify-between gap-12`}
      >
        <div className="lg:w-1/2 space-y-4">
          <h3 className="text-3xl font-bold text-slate-900">{content.title}</h3>
          <p className="text-sm text-slate-600 leading-relaxed">{content.text}</p>
          {content.buttonUrl && (
            <a
              href={content.buttonUrl}
              className="inline-flex px-5 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
            >
              {content.buttonLabel || 'Learn More'}
            </a>
          )}
        </div>
        <div className="lg:w-1/2 w-full aspect-4/3 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
          {content.imageUrl ? (
            <img src={content.imageUrl} alt={content.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-400 font-semibold text-xs">
              Visual Graphic
            </div>
          )}
        </div>
      </div>
    </SectionWrapper>
  );
}

// 12. CUSTOM HTML
export function CustomHtmlSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, settings } = section;

  return (
    <SectionWrapper settings={settings}>
      <div dangerouslySetInnerHTML={{ __html: content.html || '' }} />
    </SectionWrapper>
  );
}

// 13. SPACER / DIVIDER
export function SpacerSection({ section }: { section: SectionInstance<SectionContent> }) {
  const { content, variant } = section;
  const h = content.height || '48px';

  if (variant === 'divider-line') {
    return (
      <div className="container mx-auto px-4" style={{ paddingTop: '24px', paddingBottom: '24px' }}>
        <hr className="border-t border-[var(--color-border,#e2e8f0)]" />
      </div>
    );
  }

  if (variant === 'divider-gradient') {
    return (
      <div className="container mx-auto px-4" style={{ paddingTop: '24px', paddingBottom: '24px' }}>
        <div className="h-0.5 bg-gradient-to-r from-transparent via-[var(--color-primary,#2563eb)] to-transparent opacity-60" />
      </div>
    );
  }

  return <div style={{ height: h }} />;
}

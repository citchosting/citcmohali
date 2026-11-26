'use client';
// packages/sections/src/components/counselling-form.tsx

import React, { useState } from 'react';

export interface CounsellingCourseOption {
  id: string;
  title: string;
  slug: string;
}

export interface CounsellingFormProps {
  variant?: 'inline' | 'modal';
  source: string;
  prefillCourse?: string;
  courses?: CounsellingCourseOption[];
  phone?: string;
  whatsapp?: string;
  leadResponsePromise?: string;
  apiBaseUrl?: string;
  onSuccess?: () => void;
}

export function CounsellingForm({
  variant = 'inline',
  source,
  prefillCourse,
  courses = [],
  phone,
  whatsapp,
  leadResponsePromise = 'We call back within 2 working hours',
  apiBaseUrl,
  onSuccess,
}: CounsellingFormProps) {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [courseInterest, setCourseInterest] = useState(prefillCourse || 'not-sure');
  const [consentGiven, setConsentGiven] = useState(true);
  const [website, setWebsite] = useState(''); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const digits = mobile.replace(/\D/g, '').slice(-10);
    if (!name.trim() || digits.length !== 10) {
      setError('Please enter your name and a valid 10-digit mobile number.');
      return;
    }
    if (!consentGiven) {
      setError('Please accept the consent checkbox so our counsellor can contact you.');
      return;
    }

    setSubmitting(true);
    try {
      const base =
        apiBaseUrl ||
        (typeof window !== 'undefined'
          ? process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'
          : 'http://localhost:4000');

      const params =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

      const res = await fetch(`${base}/public/counselling-leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          mobile: digits,
          courseInterest,
          source,
          consentGiven,
          website,
          pageUrl: typeof window !== 'undefined' ? window.location.href : undefined,
          utmSource: params?.get('utm_source') || undefined,
          utmMedium: params?.get('utm_medium') || undefined,
          utmCampaign: params?.get('utm_campaign') || undefined,
          deviceType:
            typeof window !== 'undefined' && window.innerWidth < 768 ? 'mobile' : 'desktop',
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || 'Submission failed. Please try again.');
      }

      setSubmitted(true);
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please call us directly.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] text-center space-y-3">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 font-bold text-xl">
          ✓
        </div>
        <h3 className="text-lg font-bold text-[var(--color-text)]">Thank You, {name}!</h3>
        <p className="text-sm text-[var(--color-text-muted)]">
          Your free counselling request is confirmed. {leadResponsePromise}.
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          {phone && (
            <a
              href={`tel:${phone.replace(/\s+/g, '')}`}
              className="px-4 py-2 rounded-lg text-xs font-semibold border border-[var(--color-border)] text-[var(--color-text)]"
            >
              Call {phone}
            </a>
          )}
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white"
            >
              Chat on WhatsApp
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`space-y-3.5 ${
        variant === 'inline'
          ? 'p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-lg'
          : ''
      }`}
    >
      <div>
        <h3 className="text-lg font-bold text-[var(--color-text)]">Book Free Career Counselling</h3>
        <p className="text-xs text-[var(--color-text-muted)]">{leadResponsePromise}</p>
      </div>

      {/* Honeypot */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />

      <div>
        <label className="block text-xs font-medium text-[var(--color-text)] mb-1">Full Name *</label>
        <input
          type="text"
          required
          placeholder="Your full name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-[var(--color-text)] mb-1">Mobile Number *</label>
        <div className="flex">
          <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-[var(--color-border)] bg-[var(--color-bg-subtle)] text-xs font-semibold text-[var(--color-text-muted)]">
            +91
          </span>
          <input
            type="tel"
            required
            inputMode="numeric"
            maxLength={10}
            placeholder="9876543210"
            value={mobile}
            onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
            className="flex-1 px-3.5 py-2.5 rounded-r-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[var(--color-text)] mb-1">Course of Interest</label>
        <select
          value={courseInterest}
          onChange={(e) => setCourseInterest(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] text-sm"
        >
          <option value="not-sure">Not sure yet — help me choose</option>
          {courses.map((c) => (
            <option key={c.id} value={c.title}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      <label className="flex items-start gap-2 text-xs text-[var(--color-text-muted)] cursor-pointer">
        <input
          type="checkbox"
          checked={consentGiven}
          onChange={(e) => setConsentGiven(e.target.checked)}
          className="mt-0.5 rounded border-[var(--color-border)]"
        />
        <span>I agree to receive course details via phone or WhatsApp from CITC.</span>
      </label>

      {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-3 px-4 rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white font-semibold text-sm hover:opacity-95 disabled:opacity-60 transition-opacity"
      >
        {submitting ? 'Submitting...' : 'Book Free Counselling →'}
      </button>
    </form>
  );
}


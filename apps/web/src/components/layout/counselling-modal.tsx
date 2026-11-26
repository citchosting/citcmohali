'use client';
// apps/web/src/components/layout/counselling-modal.tsx

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CounsellingForm, type CounsellingCourseOption } from '@citc/sections';

interface OpenCounsellingOpts {
  source?: string;
  course?: string;
}

export function openCounselling(opts: OpenCounsellingOpts = {}) {
  if (typeof window !== 'undefined') {
    const fn = (window as unknown as { __openCounselling?: (o: OpenCounsellingOpts) => void })
      .__openCounselling;
    fn?.(opts);
  }
}

export function CounsellingModal({
  courses = [],
  phone,
  whatsapp,
  leadResponsePromise,
}: {
  courses?: CounsellingCourseOption[];
  phone?: string;
  whatsapp?: string;
  leadResponsePromise?: string;
}) {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState('modal');
  const [prefillCourse, setPrefillCourse] = useState<string | undefined>(undefined);

  useEffect(() => {
    (window as unknown as { __openCounselling?: (o: OpenCounsellingOpts) => void }).__openCounselling = (
      opts = {},
    ) => {
      setSource(opts.source || 'modal');
      setPrefillCourse(opts.course);
      setOpen(true);
    };
    return () => {
      delete (window as unknown as { __openCounselling?: unknown }).__openCounselling;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    document.body.dataset.counsellingModalOpen = 'true';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      delete document.body.dataset.counsellingModalOpen;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Book Free Career Counselling"
      onClick={() => setOpen(false)}
    >
      <div
        className="bg-[var(--color-bg)] text-[var(--color-text)] w-full h-full sm:h-auto sm:max-w-md sm:rounded-2xl shadow-2xl border border-[var(--color-border)] p-6 relative overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close counselling modal"
          className="absolute top-4 right-4 p-2 rounded-lg text-[var(--color-text-muted)] hover:bg-[var(--color-surface)]"
        >
          <X className="w-5 h-5" />
        </button>

        <CounsellingForm
          variant="modal"
          source={source}
          prefillCourse={prefillCourse}
          courses={courses}
          phone={phone}
          whatsapp={whatsapp}
          leadResponsePromise={leadResponsePromise}
        />
      </div>
    </div>
  );
}


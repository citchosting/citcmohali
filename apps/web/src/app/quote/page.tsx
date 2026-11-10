// apps/web/src/app/quote/page.tsx
import { QuoteForm } from '@/components/forms/quote-form';

export default function QuotePage() {
  return (
    <div className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-[var(--color-primary,#2563eb)]">
          Fast Technical Scoping
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-[var(--color-text,#0f172a)] tracking-tight">
          Request an Engineering Quote
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-muted,#64748b)] leading-relaxed">
          Tell us about your technical requirements, estimated timeline, and goals. Our solution architects will construct a preliminary scope, technology roadmap, and transparent cost model.
        </p>
      </div>

      <QuoteForm />
    </div>
  );
}


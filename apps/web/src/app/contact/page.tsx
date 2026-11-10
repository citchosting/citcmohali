// apps/web/src/app/contact/page.tsx
import { CitcForm } from '@/components/forms/citc-form';
import { Mail, Phone, MapPin, Clock, ShieldCheck, Sparkles } from 'lucide-react';

export default function ContactPage() {
  return (
    <div className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-[var(--color-primary,#2563eb)]">
          Connect With Our Team
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-[var(--color-text,#0f172a)] tracking-tight">
          Let’s Build Something Remarkable
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-muted,#64748b)] leading-relaxed">
          Whether you are evaluating a cloud migration, re-architecting legacy applications, or launching an enterprise AI platform, our senior engineers are here to advise.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
        {/* Contact Info Sidebar */}
        <div className="space-y-6 lg:col-span-1">
          <div className="p-8 rounded-2xl bg-[var(--color-surface,#f8fafc)] border border-[var(--color-border,#e2e8f0)] space-y-6">
            <h2 className="text-lg font-bold text-[var(--color-text,#0f172a)]">Corporate Headquarters</h2>
            <div className="space-y-4 text-xs sm:text-sm text-[var(--color-text-muted,#64748b)]">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[var(--color-primary,#2563eb)] shrink-0 mt-0.5" />
                <span>CITC Tower, Sector 74, Mohali, Punjab 160071, India</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-[var(--color-primary,#2563eb)] shrink-0" />
                <a href="mailto:contact@citc.in" className="hover:text-[var(--color-primary,#2563eb)]">
                  contact@citc.in
                </a>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-[var(--color-primary,#2563eb)] shrink-0" />
                <span>+91 172 500 0000</span>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-[var(--color-primary,#2563eb)] shrink-0" />
                <span>Mon – Fri, 9:00 AM – 6:00 PM IST</span>
              </div>
            </div>

            <div className="pt-6 border-t border-[var(--color-border,#e2e8f0)] space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-text,#0f172a)]">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>NDA &amp; IP Protection Guaranteed</span>
              </div>
              <p className="text-xs text-[var(--color-text-muted,#64748b)]">
                We sign standard enterprise non-disclosure agreements prior to technical scoping sessions.
              </p>
            </div>
          </div>
        </div>

        {/* Contact Form Container */}
        <div className="lg:col-span-2 p-8 sm:p-10 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 mb-6">Send an Inquiry</h2>
          <CitcForm formKey="contact" />
        </div>
      </div>
    </div>
  );
}


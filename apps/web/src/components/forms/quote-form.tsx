'use client';
// apps/web/src/components/forms/quote-form.tsx

import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Loader2,
  FileText,
  DollarSign,
  Calendar,
  Layers,
} from 'lucide-react';

export function QuoteForm() {
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;

  const [services, setServices] = useState<string[]>([]);
  const [budget, setBudget] = useState('$25,000 - $50,000');
  const [timeline, setTimeline] = useState('1 - 2 Months');
  const [details, setDetails] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [consent, setConsent] = useState(false);

  // Honeypot
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const serviceOptions = [
    { id: 'web', label: 'Custom Web Platform & SaaS', desc: 'Next.js, Node.js, distributed microservices' },
    { id: 'mobile', label: 'Mobile App (iOS & Android)', desc: 'React Native, Flutter, native Swift/Kotlin' },
    { id: 'cloud', label: 'Cloud & DevOps Architecture', desc: 'AWS/GCP, Kubernetes, CI/CD pipelines' },
    { id: 'ai', label: 'AI & Machine Learning Solutions', desc: 'LLM agents, vector search, predictive models' },
    { id: 'audit', label: 'Cybersecurity & Code Audit', desc: 'Penetration testing, compliance & hardening' },
  ];

  const budgetOptions = ['Under $10,000', '$10,000 - $25,000', '$25,000 - $50,000', '$50,000 - $100,000', '$100,000+'];
  const timelineOptions = ['Immediate (1-2 weeks)', '1 - 2 Months', '3 - 6 Months', 'Flexible'];

  function toggleService(id: string) {
    if (services.includes(id)) {
      setServices(services.filter((s) => s !== id));
    } else {
      setServices([...services, id]);
    }
  }

  function handleNext() {
    if (currentStep === 1 && services.length === 0) {
      setErrorMsg('Please select at least one service category.');
      return;
    }
    if (currentStep === 3 && !details.trim()) {
      setErrorMsg('Please provide a brief description of your project scope.');
      return;
    }
    setErrorMsg('');
    setCurrentStep((prev) => Math.min(totalSteps, prev + 1));
  }

  function handleBack() {
    setErrorMsg('');
    setCurrentStep((prev) => Math.max(1, prev - 1));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !email || !consent) {
      setErrorMsg('Please complete all required fields and accept the privacy policy.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const res = await fetch(`${apiUrl}/public/forms/quote/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: {
            services,
            budget,
            timeline,
            details,
            name,
            email,
            phone,
            company,
            consent,
          },
          _hp: honeypot,
          sourceUrl: typeof window !== 'undefined' ? window.location.href : '',
        }),
      });

      const json = await res.json();
      if (res.ok && json.success !== false) {
        setSubmitted(true);
      } else {
        setErrorMsg(json.error?.message || json.message || 'Submission failed. Please check inputs.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error. Please try again later.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="p-10 rounded-2xl bg-white border border-slate-200 shadow-xl text-center space-y-4 max-w-2xl mx-auto">
        <CheckCircle className="w-14 h-14 text-emerald-600 mx-auto" />
        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Quote Request Submitted!</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Thank you, <strong>{name}</strong>! An enterprise architect is reviewing your project parameters.
          We will send a detailed technical estimation to <strong>{email}</strong> within 24-48 business hours.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden max-w-3xl mx-auto">
      {/* Progress Header */}
      <div className="bg-slate-50 border-b border-slate-200 p-6 sm:p-8">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          <span>Step {currentStep} of {totalSteps}</span>
          <span className="text-blue-600">
            {currentStep === 1 && 'Technical Capabilities'}
            {currentStep === 2 && 'Budget & Timeline'}
            {currentStep === 3 && 'Project Scope'}
            {currentStep === 4 && 'Contact Information'}
          </span>
        </div>
        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-all duration-300"
            style={{ width: `${(currentStep / totalSteps) * 100}%` }}
          />
        </div>
      </div>

      <div className="p-6 sm:p-8 space-y-6">
        {/* Hidden Honeypot */}
        <div style={{ display: 'none', position: 'absolute', left: '-9999px' }} aria-hidden="true">
          <input
            type="text"
            name="_hp"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* STEP 1: Services Selection */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">What services does your project require?</h3>
            <p className="text-xs text-slate-500">Select all capabilities that apply to your engagement.</p>
            <div className="grid grid-cols-1 gap-3 pt-2">
              {serviceOptions.map((opt) => {
                const isSelected = services.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleService(opt.id)}
                    className={`flex items-start text-left p-4 rounded-xl border transition-all ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="text-sm font-bold text-slate-900">{opt.label}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{opt.desc}</div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <CheckCircle className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2: Budget & Timeline */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Estimated Budget</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {budgetOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setBudget(opt)}
                    className={`p-3 text-xs font-bold rounded-lg border text-left transition-all ${
                      budget === opt
                        ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/20'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Desired Timeline</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {timelineOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setTimeline(opt)}
                    className={`p-3 text-xs font-bold rounded-lg border text-left transition-all ${
                      timeline === opt
                        ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/20'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Project Requirements */}
        {currentStep === 3 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Project Requirements & Scope</h3>
            <p className="text-xs text-slate-500">
              Provide context regarding objectives, target users, legacy architectures, or key deliverables.
            </p>
            <textarea
              rows={6}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="e.g. We are building a multi-tenant B2B fintech platform requiring real-time ledger settlement, microservices architecture on AWS, and automated compliance reports..."
              className="w-full p-4 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white leading-relaxed"
            />
          </div>
        )}

        {/* STEP 4: Contact Details */}
        {currentStep === 4 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Where should we deliver your quote?</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Vikram Malhotra"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Work Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vikram@enterprise.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 00000"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Company / Organization</label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Apex Global Solutions"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer pt-3">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded mt-0.5"
              />
              <span className="text-xs text-slate-600 leading-relaxed">
                I agree to the privacy policy and consent to CITC contacting me regarding this quote request.
              </span>
            </label>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-6 border-t border-slate-100">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          ) : <div />}

          {currentStep < totalSteps ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors shadow-sm"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="inline-flex items-center gap-2 px-8 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <span>Request Proposal &amp; Quote</span>
                  <CheckCircle className="w-4 h-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}


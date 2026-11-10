'use client';
// apps/web/src/components/forms/citc-form.tsx

import React, { useState, useEffect } from 'react';
import type { FormField } from '@citc/shared';
import { Send, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

interface CitcFormProps {
  formKey: string;
  className?: string;
  onSuccess?: () => void;
}

export function CitcForm({ formKey, className = '', onSuccess }: CitcFormProps) {
  const [fields, setFields] = useState<FormField[]>([]);
  const [loadingSchema, setLoadingSchema] = useState(true);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Honeypot field state (invisible to real humans)
  const [honeypot, setHoneypot] = useState('');

  useEffect(() => {
    async function fetchSchema() {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
        const res = await fetch(`${apiUrl}/public/forms/${formKey}`);
        if (res.ok) {
          const json = await res.json();
          const form = json.data || json;
          setFields(form.fields || []);
          if (form.settings?.successMessage) {
            setSuccessMessage(form.settings.successMessage);
          }
        }
      } catch (err) {
        console.error('Failed to load form schema:', err);
      } finally {
        setLoadingSchema(false);
      }
    }
    fetchSchema();
  }, [formKey]);

  function handleChange(name: string, value: any) {
    setFormData((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const res = await fetch(`${apiUrl}/public/forms/${formKey}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          data: formData,
          _hp: honeypot, // Honeypot trap
          sourceUrl: typeof window !== 'undefined' ? window.location.href : '',
        }),
      });

      const json = await res.json();
      if (res.ok && json.success !== false) {
        setSubmitted(true);
        if (json.data?.message || json.message) {
          setSuccessMessage(json.data?.message || json.message);
        }
        onSuccess?.();
      } else {
        setErrorMsg(json.error?.message || json.message || 'Submission failed. Please try again.');
      }
    } catch (err) {
      console.error('Form submission error:', err);
      setErrorMsg('Network error. Please try again later.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingSchema) {
    return (
      <div className="flex items-center justify-center p-8 text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="p-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
        <CheckCircle className="w-10 h-10 text-emerald-600 mx-auto" />
        <h3 className="text-lg font-bold text-emerald-950">Message Received!</h3>
        <p className="text-sm text-emerald-800 leading-relaxed max-w-md mx-auto">
          {successMessage || 'Thank you! Your submission has been received. Our team will contact you shortly.'}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={`space-y-5 ${className}`}>
      {/* Hidden honeypot field */}
      <div style={{ display: 'none', position: 'absolute', left: '-9999px' }} aria-hidden="true">
        <label htmlFor="_hp_input">Do not fill this</label>
        <input
          id="_hp_input"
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields.map((field) => {
          const isHalf = field.width === 'half';
          const colClass = isHalf ? 'sm:col-span-1' : 'sm:col-span-2';

          return (
            <div key={field.name} className={colClass}>
              {field.type !== 'consent' && (
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {field.label} {field.required && <span className="text-blue-600">*</span>}
                </label>
              )}

              {field.type === 'textarea' ? (
                <textarea
                  required={field.required}
                  rows={4}
                  placeholder={field.placeholder}
                  value={formData[field.name] || ''}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                />
              ) : field.type === 'select' ? (
                <select
                  required={field.required}
                  value={formData[field.name] || ''}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="">Select an option...</option>
                  {(field.options || []).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : field.type === 'consent' ? (
                <label className="flex items-start gap-2.5 cursor-pointer pt-2">
                  <input
                    type="checkbox"
                    required={field.required}
                    checked={!!formData[field.name]}
                    onChange={(e) => handleChange(field.name, e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded mt-0.5"
                  />
                  <span className="text-xs text-slate-600 leading-relaxed">{field.label}</span>
                </label>
              ) : (
                <input
                  type={field.type === 'email' ? 'email' : field.type === 'phone' ? 'tel' : 'text'}
                  required={field.required}
                  placeholder={field.placeholder}
                  value={formData[field.name] || ''}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                />
              )}
            </div>
          );
        })}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-blue-600 text-white font-bold text-sm rounded-lg hover:bg-blue-700 shadow-md transition-all disabled:opacity-50"
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Sending...</span>
          </>
        ) : (
          <>
            <Send className="w-4 h-4" />
            <span>Submit Message</span>
          </>
        )}
      </button>
    </form>
  );
}


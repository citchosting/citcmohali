'use client';
// apps/admin/src/app/(dashboard)/forms/page.tsx

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest } from '@/lib/api';
import {
  FileSpreadsheet,
  Plus,
  Edit2,
  Trash2,
  Settings,
  Mail,
  CheckCircle,
  Copy,
  ExternalLink,
  Loader2,
  X,
  ListPlus,
} from 'lucide-react';
import type { FormField, FormSettings } from '@citc/shared';

interface FormItem {
  id: string;
  name: string;
  key: string;
  fields: FormField[];
  settings: FormSettings;
  createdAt: string;
  _count?: { submissions: number };
}

export default function FormsPage() {
  const { activeSite } = useAuth();
  const [forms, setForms] = useState<FormItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingForm, setEditingForm] = useState<FormItem | null>(null);

  // Form Editor State
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [recipients, setRecipients] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(false);
  const [autoReplySubject, setAutoReplySubject] = useState('');
  const [autoReplyBody, setAutoReplyBody] = useState('');
  const [fields, setFields] = useState<FormField[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (activeSite?.siteId) {
      loadForms();
    }
  }, [activeSite?.siteId]);

  async function loadForms() {
    setLoading(true);
    try {
      const data = await apiRequest<FormItem[]>('/admin/forms');
      setForms(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load forms:', err);
    } finally {
      setLoading(false);
    }
  }

  function handleOpenCreate() {
    setEditingForm(null);
    setName('');
    setKey('');
    setRecipients('sales@citc.in');
    setSuccessMessage('Thank you! Your submission has been received.');
    setAutoReplyEnabled(true);
    setAutoReplySubject('Thank you for contacting CITC');
    setAutoReplyBody('Hi {{name}},\n\nThank you for reaching out. We will connect with you shortly.');
    setFields([
      { name: 'name', label: 'Full Name', type: 'text', required: true, width: 'half' },
      { name: 'email', label: 'Email Address', type: 'email', required: true, width: 'half' },
      { name: 'message', label: 'Message', type: 'textarea', required: true, width: 'full' },
      { name: 'consent', label: 'I agree to the privacy policy.', type: 'consent', required: true, width: 'full' },
    ]);
    setModalOpen(true);
  }

  function handleOpenEdit(form: FormItem) {
    setEditingForm(form);
    setName(form.name);
    setKey(form.key);
    const settings = form.settings || {};
    setRecipients((settings.recipients || []).join(', '));
    setSuccessMessage(settings.successMessage || 'Thank you! Your submission has been received.');
    setAutoReplyEnabled(!!settings.autoReply?.enabled);
    setAutoReplySubject(settings.autoReply?.subject || '');
    setAutoReplyBody(settings.autoReply?.body || '');
    setFields(form.fields || []);
    setModalOpen(true);
  }

  function handleAddField() {
    const fieldIndex = fields.length + 1;
    setFields([
      ...fields,
      {
        name: `field_${fieldIndex}`,
        label: `Custom Field ${fieldIndex}`,
        type: 'text',
        required: false,
        width: 'full',
      },
    ]);
  }

  function handleUpdateField(index: number, updates: Partial<FormField>) {
    const next = [...fields];
    next[index] = { ...next[index], ...updates } as FormField;
    setFields(next);
  }

  function handleRemoveField(index: number) {
    setFields(fields.filter((_, i) => i !== index));
  }

  async function handleSaveForm(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        key,
        fields,
        settings: {
          recipients: recipients.split(',').map((s) => s.trim()).filter(Boolean),
          successMessage,
          autoReply: {
            enabled: autoReplyEnabled,
            subject: autoReplySubject,
            body: autoReplyBody,
          },
          storeSubmissions: true,
        },
      };

      const url = editingForm
        ? `/admin/forms/${editingForm.id}`
        : `/admin/forms`;
      const method = editingForm ? 'PUT' : 'POST';

      await apiRequest(url, {
        method,
        body: JSON.stringify(payload),
      });

      setModalOpen(false);
      await loadForms();
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Error saving form');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteForm(id: string) {
    if (!confirm('Are you sure you want to delete this form?')) return;
    try {
      await apiRequest(`/admin/forms/${id}`, { method: 'DELETE' });
      await loadForms();
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-blue-600" />
            <span>Form Builder</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Design lead capture forms, multi-step quote workflows, and automated email notifications.
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white font-semibold text-sm rounded-lg hover:bg-blue-700 shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Create Form</span>
        </button>
      </div>

      {/* Forms Grid */}
      {loading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        </div>
      ) : forms.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200 p-8">
          <FileSpreadsheet className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No forms configured yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
            Create your first contact, quote, or lead capture form to start collecting submissions.
          </p>
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700"
          >
            Create Form
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {forms.map((form) => (
            <div
              key={form.id}
              className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 transition-all p-5 shadow-sm space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md font-semibold">
                    key: {form.key}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {form._count?.submissions || 0} submissions
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{form.name}</h3>
                <div className="text-xs text-slate-500 space-y-1">
                  <div><strong>Fields:</strong> {form.fields?.length || 0} fields</div>
                  <div className="line-clamp-1">
                    <strong>Recipients:</strong> {form.settings?.recipients?.join(', ') || 'None'}
                  </div>
                  <div>
                    <strong>Auto-Reply:</strong>{' '}
                    <span className={form.settings?.autoReply?.enabled ? 'text-emerald-600 font-semibold' : 'text-slate-400'}>
                      {form.settings?.autoReply?.enabled ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => handleOpenEdit(form)}
                  className="p-2 text-slate-600 hover:text-blue-600 hover:bg-slate-50 rounded-lg transition-colors"
                  title="Edit Form"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDeleteForm(form.id)}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Delete Form"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Builder Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-6 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-xl font-bold text-slate-900">
                {editingForm ? `Edit Form: ${editingForm.name}` : 'Create New Form'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="space-y-6">
              {/* General Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Form Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Contact Inquiry"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Form Key (Slug) *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!!editingForm}
                    value={key}
                    onChange={(e) => setKey(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                    placeholder="e.g. contact"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Email Notification Recipients (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={recipients}
                    onChange={(e) => setRecipients(e.target.value)}
                    placeholder="sales@citc.in, team@citc.in"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Success Message
                  </label>
                  <input
                    type="text"
                    value={successMessage}
                    onChange={(e) => setSuccessMessage(e.target.value)}
                    placeholder="Thank you! We will get in touch shortly."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Auto Reply Config */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoReplyEnabled}
                    onChange={(e) => setAutoReplyEnabled(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    Enable Automated Email Confirmation to Submitter
                  </span>
                </label>

                {autoReplyEnabled && (
                  <div className="space-y-3 pt-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Subject</label>
                      <input
                        type="text"
                        value={autoReplySubject}
                        onChange={(e) => setAutoReplySubject(e.target.value)}
                        placeholder="Thank you for contacting us"
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Body Text (use &#123;&#123;name&#125;&#125; for placeholder)</label>
                      <textarea
                        rows={3}
                        value={autoReplyBody}
                        onChange={(e) => setAutoReplyBody(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Form Fields Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Fields ({fields.length})</h3>
                  <button
                    type="button"
                    onClick={handleAddField}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-md transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Field</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {fields.map((f, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                    >
                      <input
                        type="text"
                        value={f.label}
                        onChange={(e) => handleUpdateField(i, { label: e.target.value })}
                        placeholder="Label"
                        className="flex-1 px-2.5 py-1 text-xs border border-slate-300 rounded"
                      />
                      <input
                        type="text"
                        value={f.name}
                        onChange={(e) => handleUpdateField(i, { name: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
                        placeholder="Key (name)"
                        className="w-28 px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                      />
                      <select
                        value={f.type}
                        onChange={(e) => handleUpdateField(i, { type: e.target.value as any })}
                        className="w-28 px-2 py-1 text-xs border border-slate-300 rounded"
                      >
                        <option value="text">Text</option>
                        <option value="email">Email</option>
                        <option value="phone">Phone</option>
                        <option value="textarea">Textarea</option>
                        <option value="select">Select</option>
                        <option value="checkbox-group">Multi-select</option>
                        <option value="radio">Radio</option>
                        <option value="file">File</option>
                        <option value="consent">Consent</option>
                      </select>
                      <label className="flex items-center gap-1 text-[11px] text-slate-600 font-medium">
                        <input
                          type="checkbox"
                          checked={f.required}
                          onChange={(e) => handleUpdateField(i, { required: e.target.checked })}
                          className="w-3.5 h-3.5"
                        />
                        <span>Req</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemoveField(i)}
                        className="p-1 text-slate-400 hover:text-red-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingForm ? 'Update Form' : 'Create Form'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

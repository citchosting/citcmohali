'use client';
// apps/admin/src/features/builder/fields/FieldRenderer.tsx

import React from 'react';
import type { FieldDefinition } from '@citc/shared';
import { MediaField } from '@/components/media/MediaField';
import { CitcEditor } from '@/components/editor/citc-editor';
import { Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { getByPath } from '../store';

interface FieldRendererProps {
  fields: FieldDefinition[];
  content: Record<string, unknown>;
  onChange: (path: string, value: unknown) => void;
  prefix?: string;
}

export function FieldRenderer({ fields, content, onChange, prefix = '' }: FieldRendererProps) {
  return (
    <div className="space-y-4">
      {fields.map((field) => {
        const path = prefix ? `${prefix}.${field.name}` : field.name;
        const val = getByPath(content, path) ?? field.defaultValue;

        if (field.widget === 'text') {
          return (
            <div key={path}>
              <label className="block text-xs font-medium text-slate-700 mb-1">{field.label}</label>
              <input
                type="text"
                value={String(val ?? '')}
                onChange={(e) => onChange(path, e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
              />
              {field.description && <p className="text-[11px] text-slate-400 mt-1">{field.description}</p>}
            </div>
          );
        }

        if (field.widget === 'textarea') {
          return (
            <div key={path}>
              <label className="block text-xs font-medium text-slate-700 mb-1">{field.label}</label>
              <textarea
                rows={3}
                value={String(val ?? '')}
                onChange={(e) => onChange(path, e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
              />
            </div>
          );
        }

        if (field.widget === 'number') {
          return (
            <div key={path}>
              <label className="block text-xs font-medium text-slate-700 mb-1">{field.label}</label>
              <input
                type="number"
                value={Number(val ?? 0)}
                onChange={(e) => onChange(path, Number(e.target.value))}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
              />
            </div>
          );
        }

        if (field.widget === 'toggle') {
          return (
            <label key={path} className="flex items-center justify-between py-1 cursor-pointer">
              <span className="text-xs font-medium text-slate-700">{field.label}</span>
              <input
                type="checkbox"
                checked={Boolean(val)}
                onChange={(e) => onChange(path, e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
            </label>
          );
        }

        if (field.widget === 'select' || field.widget === 'color-token') {
          return (
            <div key={path}>
              <label className="block text-xs font-medium text-slate-700 mb-1">{field.label}</label>
              <select
                value={String(val ?? '')}
                onChange={(e) => onChange(path, e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                {(field.options || []).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          );
        }

        if (field.widget === 'media') {
          return (
            <div key={path}>
              <MediaField
                label={field.label}
                value={String(val ?? '')}
                onChange={(id) => onChange(path, id || '')}
              />
            </div>
          );
        }

        if (field.widget === 'richtext') {
          return (
            <div key={path}>
              <label className="block text-xs font-medium text-slate-700 mb-1">{field.label}</label>
              <CitcEditor
                docId={path}
                value={val}
                onChange={(json) => onChange(path, json)}
                profile="compact"
              />
            </div>
          );
        }

        if (field.widget === 'link') {
          const linkObj = (val as { label?: string; href?: string }) || {};
          return (
            <div key={path} className="p-2.5 border border-slate-200 rounded-lg space-y-2 bg-slate-50/50">
              <div className="text-xs font-semibold text-slate-700">{field.label}</div>
              <input
                type="text"
                placeholder="Button / Link label"
                value={linkObj.label || ''}
                onChange={(e) => onChange(path, { ...linkObj, label: e.target.value })}
                className="w-full px-2.5 py-1 border border-slate-300 rounded text-xs bg-white"
              />
              <input
                type="text"
                placeholder="URL or action:open-counselling"
                value={linkObj.href || ''}
                onChange={(e) => onChange(path, { ...linkObj, href: e.target.value })}
                className="w-full px-2.5 py-1 border border-slate-300 rounded text-xs bg-white"
              />
            </div>
          );
        }

        if (field.widget === 'repeater') {
          const items = Array.isArray(val) ? (val as Array<Record<string, unknown>>) : [];
          return (
            <div key={path} className="space-y-2 border border-slate-200 rounded-lg p-3 bg-slate-50/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">{field.label}</span>
                <button
                  type="button"
                  onClick={() => onChange(path, [...items, {}])}
                  className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              {items.map((item, idx) => (
                <div key={idx} className="p-2.5 bg-white border border-slate-200 rounded-lg space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                    <span className="text-[11px] font-medium text-slate-500">Item #{idx + 1}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          const next = [...items];
                          const tmp = next[idx - 1]!;
                          next[idx - 1] = next[idx]!;
                          next[idx] = tmp;
                          onChange(path, next);
                        }}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === items.length - 1}
                        onClick={() => {
                          const next = [...items];
                          const tmp = next[idx + 1]!;
                          next[idx + 1] = next[idx]!;
                          next[idx] = tmp;
                          onChange(path, next);
                        }}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onChange(path, items.filter((_, i) => i !== idx))}
                        className="p-1 text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  {(field.fields || []).map((sub) => (
                    <div key={sub.name}>
                      <label className="block text-[11px] text-slate-600 mb-0.5">{sub.label}</label>
                      <input
                        type="text"
                        value={String(item[sub.name] ?? '')}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...item, [sub.name]: e.target.value };
                          onChange(path, next);
                        }}
                        className="w-full px-2.5 py-1 border border-slate-300 rounded text-xs"
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          );
        }

        // Fallback text input for icon-picker, collection-picker, etc.
        return (
          <div key={path}>
            <label className="block text-xs font-medium text-slate-700 mb-1">{field.label}</label>
            <input
              type="text"
              value={typeof val === 'string' ? val : JSON.stringify(val ?? '')}
              onChange={(e) => onChange(path, e.target.value)}
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
            />
          </div>
        );
      })}
    </div>
  );
}


'use client';
// apps/admin/src/app/(dashboard)/menus/page.tsx

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest, ApiError } from '@/lib/api';
import {
  Menu as MenuIcon,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Save,
  Check,
  AlertTriangle,
  Link as LinkIcon,
  FolderTree,
} from 'lucide-react';

interface MenuItem {
  id: string;
  label: string;
  url: string;
  target?: '_self' | '_blank';
  badge?: {
    text: string;
    color: string;
  };
  mega?: boolean;
  children?: MenuItem[];
  description?: string;
}

const MENU_LOCATIONS = [
  { key: 'header', label: 'Header Navigation' },
  { key: 'topbar', label: 'Topbar Announcement Links' },
  { key: 'footer-1', label: 'Footer Column 1 (Solutions)' },
  { key: 'footer-2', label: 'Footer Column 2 (Industries)' },
  { key: 'footer-3', label: 'Footer Column 3 (Company)' },
  { key: 'footer-4', label: 'Footer Column 4 (Resources)' },
  { key: 'legal', label: 'Legal Bottom Bar' },
];

export default function MenusPage() {
  const { activeSite } = useAuth();
  const siteId = activeSite?.siteId;

  const [activeLocation, setActiveLocation] = useState<string>('header');
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Load menu for active location
  const fetchMenu = async (locKey: string) => {
    if (!siteId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ key: string; items: MenuItem[] }>(`/admin/menus/${locKey}`, {
        siteId,
      });
      setItems(res?.items || []);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to load menu';
      setError(msg);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu(activeLocation);
  }, [siteId, activeLocation]);

  const handleSave = async () => {
    if (!siteId) return;
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/admin/menus/${activeLocation}`, {
        method: 'PUT',
        siteId,
        body: { items },
      });
      setSuccess('Menu saved and public site revalidated.');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : 'Failed to save menu';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleAddItem = (parentIndex?: number) => {
    const newItem: MenuItem = {
      id: `item_${Date.now()}`,
      label: 'New Link',
      url: '/',
      target: '_self',
    };

    if (parentIndex !== undefined) {
      const updated = [...items];
      const parent = updated[parentIndex];
      if (parent) {
        if (!parent.children) {
          parent.children = [];
        }
        parent.children.push(newItem);
        setItems(updated);
      }
    } else {
      setItems([...items, newItem]);
    }
  };

  const handleRemoveItem = (index: number, childIndex?: number) => {
    const updated = [...items];
    if (childIndex !== undefined && updated[index]?.children) {
      updated[index].children!.splice(childIndex, 1);
    } else {
      updated.splice(index, 1);
    }
    setItems(updated);
  };

  const handleMoveItem = (index: number, direction: 'up' | 'down', childIndex?: number) => {
    const updated = [...items];
    if (childIndex !== undefined) {
      const parent = updated[index];
      if (!parent?.children) return;
      const children = parent.children;
      const targetIdx = direction === 'up' ? childIndex - 1 : childIndex + 1;
      if (targetIdx < 0 || targetIdx >= children.length) return;
      const temp = children[childIndex];
      const target = children[targetIdx];
      if (temp && target) {
        children[childIndex] = target;
        children[targetIdx] = temp;
      }
    } else {
      const targetIdx = direction === 'up' ? index - 1 : index + 1;
      if (targetIdx < 0 || targetIdx >= updated.length) return;
      const temp = updated[index];
      const target = updated[targetIdx];
      if (temp && target) {
        updated[index] = target;
        updated[targetIdx] = temp;
      }
    }
    setItems(updated);
  };

  const handleUpdateItem = (
    fields: Partial<MenuItem>,
    index: number,
    childIndex?: number,
  ) => {
    const updated = [...items];
    if (childIndex !== undefined) {
      const parent = updated[index];
      if (parent?.children?.[childIndex]) {
        parent.children[childIndex] = { ...parent.children[childIndex], ...fields };
      }
    } else {
      if (updated[index]) {
        updated[index] = { ...updated[index], ...fields };
      }
    }
    setItems(updated);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <MenuIcon className="w-6 h-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Menus & Navigation</h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Build and manage hierarchical site menus, mega menus, topbar links, and footer navigation columns.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm transition-colors cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 font-bold">
            ✕
          </button>
        </div>
      )}
      {success && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess(null)} className="text-emerald-500 hover:text-emerald-700 font-bold">
            ✕
          </button>
        </div>
      )}

      {/* Location Navigation Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-2 border-b border-slate-200">
        {MENU_LOCATIONS.map((loc) => (
          <button
            key={loc.key}
            onClick={() => setActiveLocation(loc.key)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
              activeLocation === loc.key
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            {loc.label}
          </button>
        ))}
      </div>

      {/* Menu Items Editor Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderTree className="w-4 h-4 text-slate-500" />
            <span className="font-bold text-sm text-slate-800">
              {MENU_LOCATIONS.find((l) => l.key === activeLocation)?.label} Structure
            </span>
            <span className="text-xs text-slate-400">({items.length} top-level items)</span>
          </div>

          <button
            onClick={() => handleAddItem()}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Item</span>
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading menu items...</div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-lg p-6">
            <LinkIcon className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-600">No menu items configured.</p>
            <p className="text-xs text-slate-400 mt-1 mb-4">
              Add links or mega menu columns to display in this location.
            </p>
            <button
              onClick={() => handleAddItem()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add First Item</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item, index) => (
              <div
                key={item.id || index}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
              >
                {/* Main Item Row */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  {/* Reorder Buttons */}
                  <div className="flex items-center gap-1 text-slate-400">
                    <button
                      onClick={() => handleMoveItem(index, 'up')}
                      disabled={index === 0}
                      className="p-1 hover:text-slate-800 disabled:opacity-20 cursor-pointer"
                      title="Move Up"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleMoveItem(index, 'down')}
                      disabled={index === items.length - 1}
                      className="p-1 hover:text-slate-800 disabled:opacity-20 cursor-pointer"
                      title="Move Down"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Label & URL Inputs */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 flex-1">
                    <div className="sm:col-span-4">
                      <input
                        type="text"
                        placeholder="Label (e.g. Services)"
                        value={item.label}
                        onChange={(e) => handleUpdateItem({ label: e.target.value }, index)}
                        className="w-full px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-md text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        placeholder="URL (e.g. /services)"
                        value={item.url}
                        onChange={(e) => handleUpdateItem({ url: e.target.value }, index)}
                        className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <select
                        value={item.target || '_self'}
                        onChange={(e) =>
                          handleUpdateItem(
                            { target: e.target.value as '_self' | '_blank' },
                            index,
                          )
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none"
                      >
                        <option value="_self">Same Tab (_self)</option>
                        <option value="_blank">New Tab (_blank)</option>
                      </select>
                    </div>
                  </div>

                  {/* Actions (Delete & Add Child) */}
                  <div className="flex items-center gap-1.5 ml-auto">
                    {activeLocation === 'header' && (
                      <button
                        onClick={() => handleUpdateItem({ mega: !item.mega }, index)}
                        className={`px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                          item.mega
                            ? 'bg-purple-100 text-purple-700 border-purple-300'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                        title="Enable Mega Menu dropdown format"
                      >
                        Mega
                      </button>
                    )}

                    <button
                      onClick={() => handleAddItem(index)}
                      className="px-2 py-1 text-[11px] font-semibold text-blue-700 bg-white border border-blue-200 hover:bg-blue-50 rounded cursor-pointer"
                      title="Add Nested Child Item"
                    >
                      + Sub-item
                    </button>

                    <button
                      onClick={() => handleRemoveItem(index)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                      title="Remove Item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Nested Sub-items (Level 2) */}
                {item.children && item.children.length > 0 && (
                  <div className="pl-6 sm:pl-8 border-l-2 border-blue-200 space-y-2 mt-2">
                    {item.children.map((child, cIndex) => (
                      <div
                        key={child.id || cIndex}
                        className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 bg-white rounded-lg border border-slate-200"
                      >
                        {/* Child Reorder */}
                        <div className="flex items-center gap-0.5 text-slate-400">
                          <button
                            onClick={() => handleMoveItem(index, 'up', cIndex)}
                            disabled={cIndex === 0}
                            className="p-0.5 hover:text-slate-800 disabled:opacity-20 cursor-pointer"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleMoveItem(index, 'down', cIndex)}
                            disabled={cIndex === item.children!.length - 1}
                            className="p-0.5 hover:text-slate-800 disabled:opacity-20 cursor-pointer"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Child Inputs */}
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 flex-1">
                          <div className="sm:col-span-4">
                            <input
                              type="text"
                              placeholder="Sub-item Label"
                              value={child.label}
                              onChange={(e) =>
                                handleUpdateItem({ label: e.target.value }, index, cIndex)
                              }
                              className="w-full px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded text-slate-800 focus:outline-none"
                            />
                          </div>
                          <div className="sm:col-span-5">
                            <input
                              type="text"
                              placeholder="URL (e.g. /services/web)"
                              value={child.url}
                              onChange={(e) =>
                                handleUpdateItem({ url: e.target.value }, index, cIndex)
                              }
                              className="w-full px-2.5 py-1 text-xs font-mono bg-slate-50 border border-slate-200 rounded text-slate-700 focus:outline-none"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <input
                              type="text"
                              placeholder="Description / subtitle"
                              value={child.description || ''}
                              onChange={(e) =>
                                handleUpdateItem({ description: e.target.value }, index, cIndex)
                              }
                              className="w-full px-2.5 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded text-slate-600 focus:outline-none"
                            />
                          </div>
                        </div>

                        {/* Child Delete */}
                        <button
                          onClick={() => handleRemoveItem(index, cIndex)}
                          className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer ml-auto"
                          title="Remove sub-item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

'use client';
// apps/admin/src/components/media/MediaLibraryModal.tsx

import React, { useState, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import {
  X,
  Search,
  Upload,
  Image as ImageIcon,
  Film,
  FileText,
  Check,
  Loader2,
  AlertCircle,
} from 'lucide-react';

export interface MediaLibraryItem {
  id: string;
  filename: string;
  originalFilename: string;
  kind: 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'AUDIO' | 'SVG' | 'OTHER';
  mimeType: string;
  byteSize: number;
  width?: number;
  height?: number;
  alt?: string;
  title?: string;
  url?: string;
  variants?: Array<{ format: string; width: number; url: string }>;
}

interface MediaLibraryModalProps {
  onSelect: (item: MediaLibraryItem) => void;
  onClose: () => void;
  accept?: 'image' | 'video' | 'svg' | 'document' | 'any';
  multiple?: boolean;
}

export function MediaLibraryModal({
  onSelect,
  onClose,
  accept = 'image',
}: MediaLibraryModalProps) {
  const [items, setItems] = useState<MediaLibraryItem[]>([]);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchItems = async () => {
    setLoading(true);
    try {
      let mimeFilter = '';
      if (accept === 'image') mimeFilter = 'image/';
      if (accept === 'video') mimeFilter = 'video/';
      if (accept === 'svg') mimeFilter = 'image/svg';

      const q = search.trim();
      const params = new URLSearchParams({ limit: '60' });
      if (q) params.set('q', q);
      if (mimeFilter) params.set('mimeType', mimeFilter);

      const res = await api.get<{ data?: MediaLibraryItem[]; items?: MediaLibraryItem[] }>(
        `/admin/media?${params.toString()}`,
      );
      const list = Array.isArray(res) ? res : res.data || res.items || [];
      setItems(list);
    } catch (err: unknown) {
      console.error('Failed to load media library:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [search, accept]);

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'library');

      const res = await api.upload<{ data?: MediaLibraryItem } | MediaLibraryItem>(
        '/admin/media/upload',
        formData,
      );
      const uploadedItem = (res as { data?: MediaLibraryItem }).data || (res as MediaLibraryItem);
      if (uploadedItem && uploadedItem.id) {
        setItems((prev) => [uploadedItem, ...prev]);
        setSelectedId(uploadedItem.id);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const selectedItem = items.find((i) => i.id === selectedId);

  const getMediaUrl = (item: MediaLibraryItem) => {
    if (item.url) return item.url;
    if (item.variants && item.variants.length > 0 && item.variants[0]?.url) {
      return item.variants[0].url;
    }
    return `/uploads/library/${item.filename}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Media Library</h3>
            <p className="text-xs text-slate-500">Select an asset or upload a new file from your computer</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-6 py-3 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by filename or title..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors"
            >
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{uploading ? 'Uploading...' : 'Upload New'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept={accept === 'image' ? 'image/*' : accept === 'video' ? 'video/*' : '*'}
              onChange={handleUploadFile}
            />
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-3 px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-600 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Media Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {[...Array(12)].map((_, i) => (
                <div key={i} className="aspect-square bg-slate-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center">
              <ImageIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">No media found</p>
              <p className="text-xs text-slate-400 mt-1">Upload an image or try a different search</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {items.map((item) => {
                const isSelected = item.id === selectedId;
                const isImg = item.kind === 'IMAGE' || item.kind === 'SVG';
                const url = getMediaUrl(item);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`relative aspect-square rounded-xl overflow-hidden border-2 text-left group transition-all ${
                      isSelected
                        ? 'border-blue-600 ring-2 ring-blue-600/30'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {isImg ? (
                      <img
                        src={url}
                        alt={item.alt || item.filename}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : item.kind === 'VIDEO' ? (
                      <div className="w-full h-full bg-slate-900 flex items-center justify-center text-white">
                        <Film className="w-8 h-8 opacity-60" />
                      </div>
                    ) : (
                      <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-500">
                        <FileText className="w-8 h-8" />
                      </div>
                    )}

                    {/* Checkmark overlay */}
                    {isSelected && (
                      <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                    )}

                    {/* Label tooltip */}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-1.5 pt-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      <p className="text-[10px] text-white truncate font-medium">{item.originalFilename || item.filename}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            {selectedItem ? (
              <span className="font-medium text-slate-700">
                Selected: {selectedItem.originalFilename || selectedItem.filename}
                {selectedItem.width ? ` (${selectedItem.width}×${selectedItem.height})` : ''}
              </span>
            ) : (
              <span>Select an asset to continue</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!selectedItem}
              onClick={() => {
                if (selectedItem) {
                  onSelect(selectedItem);
                  onClose();
                }
              }}
              className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors"
            >
              Insert Selected
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


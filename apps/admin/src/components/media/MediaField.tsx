'use client';
// apps/admin/src/components/media/MediaField.tsx

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '@/lib/api';
import {
  Upload,
  Image as ImageIcon,
  X,
  RefreshCw,
  AlertCircle,
  FolderOpen,
  Film,
  FileText,
  AlertTriangle,
} from 'lucide-react';
import { MediaLibraryModal, type MediaLibraryItem } from './MediaLibraryModal';

export interface MediaFieldProps {
  value?: string | null; // media ID (or legacy url during migration)
  onChange: (mediaId: string | null) => void;
  accept?: 'image' | 'video' | 'svg' | 'document' | 'any';
  aspectHint?: string; // e.g. "16:9", "1:1", "any"
  maxSizeMb?: number;
  label?: string;
  required?: boolean;
  className?: string;
  helperText?: string;
  folder?: string;
}

export function MediaField({
  value,
  onChange,
  accept = 'image',
  aspectHint,
  maxSizeMb = 10,
  label,
  required,
  className = '',
  helperText,
  folder = 'uploads',
}: MediaFieldProps) {
  const [mediaItem, setMediaItem] = useState<MediaLibraryItem | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLibrary, setShowLibrary] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // If value is provided and looks like a media ID (cuid or uuid), fetch media details
  useEffect(() => {
    let mounted = true;
    if (!value) {
      setMediaItem(null);
      return;
    }

    // Check if value is already a full legacy URL (fallback display)
    if (value.startsWith('http://') || value.startsWith('https://') || value.startsWith('/')) {
      setMediaItem({
        id: value,
        filename: value.split('/').pop() || 'image',
        originalFilename: value.split('/').pop() || 'image',
        kind: accept === 'video' ? 'VIDEO' : 'IMAGE',
        mimeType: 'image/jpeg',
        byteSize: 0,
        url: value,
      });
      return;
    }

    // Fetch media record from API by ID
    api
      .get<{ data?: MediaLibraryItem } | MediaLibraryItem>(`/admin/media/${value}`)
      .then((res) => {
        if (!mounted) return;
        const item = (res as { data?: MediaLibraryItem }).data || (res as MediaLibraryItem);
        if (item && item.id) {
          setMediaItem(item);
        }
      })
      .catch(() => {
        if (!mounted) return;
        // If lookup fails, show fallback placeholder with value
        setMediaItem({
          id: value,
          filename: value,
          originalFilename: value,
          kind: 'IMAGE',
          mimeType: 'image/*',
          byteSize: 0,
          url: `/uploads/${folder}/${value}`,
        });
      });

    return () => {
      mounted = false;
    };
  }, [value, folder, accept]);

  const handleUpload = useCallback(
    async (file: File) => {
      if (maxSizeMb && file.size > maxSizeMb * 1024 * 1024) {
        setError(`File size exceeds maximum limit of ${maxSizeMb} MB`);
        return;
      }

      setUploading(true);
      setError(null);
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('folder', folder);

        const res = await api.upload<{ data?: MediaLibraryItem } | MediaLibraryItem>(
          '/admin/media/upload',
          formData,
        );
        const item = (res as { data?: MediaLibraryItem }).data || (res as MediaLibraryItem);
        if (item && item.id) {
          setMediaItem(item);
          onChange(item.id);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
      } finally {
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    },
    [folder, maxSizeMb, onChange],
  );

  const getDisplayUrl = (item: MediaLibraryItem) => {
    if (item.url) return item.url;
    if (item.variants && item.variants.length > 0 && item.variants[0]?.url) {
      return item.variants[0].url;
    }
    return `/uploads/${folder}/${item.filename}`;
  };

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label className="block text-xs font-semibold text-slate-700">
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}

      {error && (
        <div className="px-3 py-1.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-600 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-red-400 hover:text-red-700 font-bold ml-2"
          >
            ×
          </button>
        </div>
      )}

      {/* Uploading State */}
      {uploading ? (
        <div className="border-2 border-dashed border-blue-200 rounded-xl p-6 bg-blue-50/40 text-center">
          <RefreshCw className="w-6 h-6 animate-spin text-blue-600 mx-auto mb-2" />
          <p className="text-xs font-semibold text-blue-800">Uploading &amp; compressing asset...</p>
          <p className="text-[11px] text-blue-500 mt-0.5">Creating optimized WebP and AVIF variants</p>
        </div>
      ) : mediaItem ? (
        /* Filled State */
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs group">
          <div className="relative aspect-video max-h-48 bg-slate-900 flex items-center justify-center overflow-hidden">
            {mediaItem.kind === 'VIDEO' ? (
              <div className="text-white flex flex-col items-center gap-1">
                <Film className="w-8 h-8 opacity-70" />
                <span className="text-xs opacity-75 font-medium">Video Asset</span>
              </div>
            ) : mediaItem.kind === 'DOCUMENT' ? (
              <div className="text-white flex flex-col items-center gap-1">
                <FileText className="w-8 h-8 opacity-70" />
                <span className="text-xs opacity-75 font-medium">Document Asset</span>
              </div>
            ) : (
              <img
                src={getDisplayUrl(mediaItem)}
                alt={mediaItem.alt || mediaItem.filename}
                className="w-full h-full object-contain"
              />
            )}

            {/* Remove button badge */}
            <button
              type="button"
              onClick={() => {
                setMediaItem(null);
                onChange(null);
              }}
              title="Remove asset"
              className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/80 hover:bg-red-600 text-white transition-colors shadow-md"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-800 truncate">
                {mediaItem.originalFilename || mediaItem.filename}
              </p>
              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                {mediaItem.width ? <span>{mediaItem.width}×{mediaItem.height}</span> : null}
                {mediaItem.byteSize ? <span>{(mediaItem.byteSize / 1024).toFixed(0)} KB</span> : null}
                {!mediaItem.alt && (mediaItem.kind === 'IMAGE' || mediaItem.kind === 'SVG') && (
                  <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                    <AlertTriangle className="w-3 h-3" /> Missing alt text
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition-colors"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={() => setShowLibrary(true)}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition-colors"
              >
                Library
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Empty Dropzone State */
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) handleUpload(f);
          }}
          className="border-2 border-dashed border-slate-200 hover:border-blue-400 hover:bg-blue-50/20 rounded-xl p-5 text-center transition-all bg-slate-50/50"
        >
          <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-2.5">
            <ImageIcon className="w-5 h-5 text-blue-600" />
          </div>

          <p className="text-xs font-semibold text-slate-700">
            Drag &amp; drop file here, or choose an action
          </p>
          {aspectHint && (
            <p className="text-[11px] text-slate-400 mt-0.5">
              Recommended aspect ratio: <span className="font-semibold text-slate-500">{aspectHint}</span>
            </p>
          )}

          <div className="flex items-center justify-center gap-2 mt-3.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload</span>
            </button>
            <button
              type="button"
              onClick={() => setShowLibrary(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors shadow-xs"
            >
              <FolderOpen className="w-3.5 h-3.5 text-slate-500" />
              <span>Choose from Library</span>
            </button>
          </div>
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept={accept === 'image' ? 'image/*' : accept === 'video' ? 'video/*' : '*'}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleUpload(f);
        }}
      />

      {helperText && <p className="text-[11px] text-slate-400">{helperText}</p>}

      {/* Media Library Modal */}
      {showLibrary && (
        <MediaLibraryModal
          accept={accept}
          onSelect={(selected) => {
            setMediaItem(selected);
            onChange(selected.id);
          }}
          onClose={() => setShowLibrary(false)}
        />
      )}
    </div>
  );
}


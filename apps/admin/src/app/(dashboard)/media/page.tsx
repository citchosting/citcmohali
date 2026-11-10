'use client';
// apps/admin/src/app/(dashboard)/media/page.tsx
// Full-featured CITC Sapphire Media Library

import React, { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/auth-context';
import { api } from '@/lib/api';
import {
  Upload,
  Folder,
  FolderPlus,
  Grid,
  List as ListIcon,
  Search,
  Image as ImageIcon,
  FileText,
  Video,
  Code,
  File,
  X,
  Check,
  Trash2,
  Copy,
  ExternalLink,
  Loader2,
  HardDrive,
  Sliders,
  CheckCircle2,
} from 'lucide-react';

interface MediaVariant {
  width: number;
  format: string;
  url: string;
  bytes: number;
}

interface MediaItem {
  id: string;
  siteId: string;
  folderId?: string | null;
  kind: 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'AUDIO' | 'SVG' | 'OTHER';
  status: 'PROCESSING' | 'READY' | 'FAILED';
  originalName: string;
  fileName: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
  optimizedBytes?: number | null;
  width?: number | null;
  height?: number | null;
  sha256: string;
  variants?: MediaVariant[] | null;
  blurDataUrl?: string | null;
  dominantColor?: string | null;
  focalX: number;
  focalY: number;
  alt?: string | null;
  title?: string | null;
  caption?: string | null;
  isPrivate: boolean;
  createdAt: string;
}

interface MediaFolder {
  id: string;
  name: string;
  siteId: string;
}

interface StorageUsage {
  totalBytes: number;
  count: number;
}

export default function MediaLibraryPage() {
  const { activeSite } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // UI States
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<string>('ALL');
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [qualityMode, setQualityMode] = useState<'visually-lossless' | 'balanced' | 'lossless'>(
    'visually-lossless',
  );
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  // Edit metadata form state
  const [editAlt, setEditAlt] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [editFocalX, setEditFocalX] = useState(0.5);
  const [editFocalY, setEditFocalY] = useState(0.5);

  const siteId = activeSite?.siteId;

  // 1. Fetch media items
  const { data: mediaData, isLoading: isLoadingMedia } = useQuery({
    queryKey: ['media', siteId, search, kindFilter, selectedFolder],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (kindFilter !== 'ALL') {
        if (kindFilter === 'IMAGE') params.set('mimeType', 'image/');
        if (kindFilter === 'DOCUMENT') params.set('mimeType', 'application/pdf');
        if (kindFilter === 'SVG') params.set('mimeType', 'image/svg');
        if (kindFilter === 'VIDEO') params.set('mimeType', 'video/');
      }
      return api.get<{ items: MediaItem[]; total: number }>(
        `/admin/media?${params.toString()}`,
        { siteId },
      );
    },
    enabled: !!siteId,
  });

  // 2. Fetch folders
  const { data: folders = [] } = useQuery({
    queryKey: ['media-folders', siteId],
    queryFn: async () => api.get<MediaFolder[]>('/admin/media/folders', { siteId }),
    enabled: !!siteId,
  });

  // 3. Fetch storage usage
  const { data: storageUsage } = useQuery({
    queryKey: ['media-storage-usage', siteId],
    queryFn: async () => api.get<StorageUsage>('/admin/media/storage-usage', { siteId }),
    enabled: !!siteId,
  });

  // When a media item is selected, load its form state
  useEffect(() => {
    if (selectedMedia) {
      setEditAlt(selectedMedia.alt || '');
      setEditTitle(selectedMedia.title || '');
      setEditCaption(selectedMedia.caption || '');
      setEditFocalX(typeof selectedMedia.focalX === 'number' ? selectedMedia.focalX : 0.5);
      setEditFocalY(typeof selectedMedia.focalY === 'number' ? selectedMedia.focalY : 0.5);
    }
  }, [selectedMedia]);

  // Mutations
  const updateMetaMutation = useMutation({
    mutationFn: async () => {
      if (!selectedMedia) return;
      return api.patch<MediaItem>(
        `/admin/media/${selectedMedia.id}`,
        {
          alt: editAlt,
          title: editTitle,
          caption: editCaption,
          focalX: editFocalX,
          focalY: editFocalY,
        },
        { siteId },
      );
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['media', siteId] });
      if (updated && selectedMedia && updated.id === selectedMedia.id) {
        setSelectedMedia(updated);
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/admin/media/${id}`, { siteId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['media', siteId] });
      queryClient.invalidateQueries({ queryKey: ['media-storage-usage', siteId] });
      setSelectedMedia(null);
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Could not delete media';
      alert(msg);
    },
  });

  const createFolderMutation = useMutation({
    mutationFn: async (name: string) => {
      return api.post('/admin/media/folders', { name }, { siteId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['media-folders', siteId] });
      setIsCreatingFolder(false);
      setNewFolderName('');
    },
  });

  // Multi-upload handler
  const handleUploadFiles = async (files: FileList | File[]) => {
    if (!files.length || !siteId) return;
    setIsUploading(true);

    try {
      const fileArray = Array.from(files);
      for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i]!;
        setUploadProgress(`Uploading ${i + 1}/${fileArray.length}: ${file.name}`);

        const formData = new FormData();
        formData.append('file', file);
        formData.append('qualityMode', qualityMode);
        if (selectedFolder) formData.append('folder', selectedFolder);

        await api.upload('/admin/media/upload', formData, { siteId });
      }

      queryClient.invalidateQueries({ queryKey: ['media', siteId] });
      queryClient.invalidateQueries({ queryKey: ['media-storage-usage', siteId] });
      setUploadProgress(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to upload files';
      alert(`Upload error: ${msg}`);
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Drag-and-drop
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleUploadFiles(e.dataTransfer.files);
    }
  };

  // Focal point click handler
  const handleFocalPointClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setEditFocalX(Math.round(x * 100) / 100);
    setEditFocalY(Math.round(y * 100) / 100);
  };

  const copyUrlToClipboard = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2500);
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const getMediaPublicUrl = (item: MediaItem) => {
    if (item.variants && item.variants.length > 0) {
      const best = item.variants[item.variants.length - 1];
      if (best) return best.url;
    }
    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
    return `${apiBase}/uploads/${item.storagePath}`;
  };

  const getFileIcon = (kind: MediaItem['kind']) => {
    switch (kind) {
      case 'IMAGE':
        return <ImageIcon className="w-5 h-5 text-blue-500" />;
      case 'SVG':
        return <Code className="w-5 h-5 text-purple-500" />;
      case 'DOCUMENT':
        return <FileText className="w-5 h-5 text-emerald-500" />;
      case 'VIDEO':
        return <Video className="w-5 h-5 text-rose-500" />;
      default:
        return <File className="w-5 h-5 text-slate-500" />;
    }
  };

  return (
    <div
      className="space-y-6"
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      {/* Header & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Media Library
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Own-server storage with lossless & visually-lossless automated WebP/AVIF generation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Quality Mode selector */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs">
            <Sliders className="w-3.5 h-3.5 text-slate-500 ml-1.5" />
            <select
              value={qualityMode}
              onChange={(e) =>
                setQualityMode(
                  e.target.value as 'visually-lossless' | 'balanced' | 'lossless',
                )
              }
              className="bg-transparent border-none text-xs font-semibold text-slate-700 focus:ring-0 cursor-pointer pr-2"
              title="Compression Quality Mode"
            >
              <option value="visually-lossless">Visually Lossless (Default)</option>
              <option value="balanced">Balanced (Smaller)</option>
              <option value="lossless">Lossless</option>
            </select>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/*,.pdf,.svg"
            className="hidden"
            onChange={(e) => e.target.files && handleUploadFiles(e.target.files)}
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/20 transition-all disabled:opacity-50 cursor-pointer"
          >
            {isUploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>{isUploading ? 'Uploading...' : 'Upload Media'}</span>
          </button>
        </div>
      </div>

      {/* Storage usage meter & Drag banner */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Storage card */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Total Storage
            </span>
            <div className="text-lg font-bold text-slate-900">
              {formatBytes(storageUsage?.totalBytes || 0)}
            </div>
            <span className="text-[11px] text-slate-500">
              {storageUsage?.count || 0} files total
            </span>
          </div>
        </div>

        {/* Drop zone banner */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="md:col-span-3 border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50/50 hover:bg-blue-50/40 rounded-xl p-4 flex items-center justify-center gap-3 transition-colors cursor-pointer text-center"
        >
          <Upload className="w-5 h-5 text-blue-500" />
          <div>
            <span className="text-xs font-semibold text-slate-700">
              Drag & drop images, SVGs, or PDFs here
            </span>
            <span className="text-[11px] text-slate-400 ml-2 hidden sm:inline">
              (Multi-file upload, auto-optimized to WebP/AVIF variants)
            </span>
          </div>
        </div>
      </div>

      {/* Upload progress message */}
      {uploadProgress && (
        <div className="p-3 bg-blue-50 border border-blue-200 text-blue-800 rounded-xl text-xs font-medium flex items-center gap-2 animate-pulse">
          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          <span>{uploadProgress}</span>
        </div>
      )}

      {/* Filters & Search & View controls */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        {/* Search */}
        <div className="relative min-w-[220px] max-w-sm flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by file name or alt text..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {/* Kind Filters */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-medium text-slate-600">
          {(['ALL', 'IMAGE', 'SVG', 'DOCUMENT', 'VIDEO'] as const).map((kind) => (
            <button
              key={kind}
              onClick={() => setKindFilter(kind)}
              className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                kindFilter === kind
                  ? 'bg-white text-blue-600 shadow-xs font-semibold'
                  : 'hover:text-slate-900'
              }`}
            >
              {kind === 'ALL'
                ? 'All'
                : kind === 'IMAGE'
                ? 'Images'
                : kind === 'SVG'
                ? 'SVGs'
                : kind === 'DOCUMENT'
                ? 'Docs'
                : 'Videos'}
            </button>
          ))}
        </div>

        {/* View toggle */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-md cursor-pointer transition-colors ${
              viewMode === 'grid' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-900'
            }`}
            title="Grid view"
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-1.5 rounded-md cursor-pointer transition-colors ${
              viewMode === 'list' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-900'
            }`}
            title="List view"
          >
            <ListIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content Area: Folders Sidebar + Gallery */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Virtual Folders Sidebar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3 h-fit">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Folder className="w-4 h-4 text-blue-500" />
              <span>Folders</span>
            </span>
            <button
              onClick={() => setIsCreatingFolder(true)}
              className="p-1 hover:bg-slate-100 rounded-md text-slate-500 hover:text-blue-600 transition-colors"
              title="Create folder"
            >
              <FolderPlus className="w-4 h-4" />
            </button>
          </div>

          {/* New folder input */}
          {isCreatingFolder && (
            <div className="flex items-center gap-1.5 pt-1">
              <input
                type="text"
                placeholder="Folder name..."
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                className="flex-1 px-2 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                autoFocus
              />
              <button
                onClick={() => newFolderName.trim() && createFolderMutation.mutate(newFolderName.trim())}
                className="p-1 bg-blue-600 text-white rounded-md hover:bg-blue-500"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  setIsCreatingFolder(false);
                  setNewFolderName('');
                }}
                className="p-1 bg-slate-200 text-slate-600 rounded-md hover:bg-slate-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="space-y-1">
            <button
              onClick={() => setSelectedFolder(null)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                selectedFolder === null
                  ? 'bg-blue-50 text-blue-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>All Media</span>
              <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full">
                {mediaData?.total ?? 0}
              </span>
            </button>

            {folders.map((folder) => (
              <button
                key={folder.id}
                onClick={() => setSelectedFolder(folder.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                  selectedFolder === folder.id
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">{folder.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Gallery Items */}
        <div className="lg:col-span-3">
          {isLoadingMedia ? (
            <div className="flex items-center justify-center py-20 bg-white rounded-xl border border-slate-200">
              <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
            </div>
          ) : !mediaData?.items || mediaData.items.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
              <ImageIcon className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-700">No media found</p>
              <p className="text-xs text-slate-400 mt-1">
                Upload files by dragging them into the box above or clicking "Upload Media".
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {mediaData.items.map((item) => {
                const isSelected = selectedMedia?.id === item.id;
                const isImage = item.kind === 'IMAGE' || item.kind === 'SVG';
                const publicUrl = getMediaPublicUrl(item);

                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedMedia(item)}
                    className={`bg-white rounded-xl border overflow-hidden cursor-pointer transition-all hover:shadow-md group relative flex flex-col ${
                      isSelected
                        ? 'border-blue-600 ring-2 ring-blue-600/30'
                        : 'border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    {/* Thumbnail preview */}
                    <div
                      className="aspect-square bg-slate-100 flex items-center justify-center overflow-hidden relative"
                      style={{
                        backgroundColor: item.dominantColor || '#f1f5f9',
                      }}
                    >
                      {isImage ? (
                        <img
                          src={publicUrl}
                          alt={item.alt || item.fileName}
                          className="w-full h-full object-cover transition-transform group-hover:scale-105"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-slate-500">
                          {getFileIcon(item.kind)}
                          <span className="text-[10px] uppercase font-semibold text-slate-400">
                            {item.mimeType.split('/')[1] || item.kind}
                          </span>
                        </div>
                      )}

                      {/* Status indicator */}
                      {item.status === 'PROCESSING' && (
                        <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-amber-500/90 text-white text-[10px] font-semibold flex items-center gap-1 shadow-xs">
                          <Loader2 className="w-2.5 h-2.5 animate-spin" />
                          <span>Processing</span>
                        </div>
                      )}
                      {item.status === 'FAILED' && (
                        <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-rose-500/90 text-white text-[10px] font-semibold shadow-xs">
                          Failed
                        </div>
                      )}
                    </div>

                    {/* Metadata summary */}
                    <div className="p-2.5 flex-1 flex flex-col justify-between">
                      <p className="text-xs font-semibold text-slate-800 truncate" title={item.originalName}>
                        {item.originalName}
                      </p>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                        <span>{formatBytes(item.sizeBytes)}</span>
                        {item.width && item.height && (
                          <span>
                            {item.width}×{item.height}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            // List View
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-400 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">File</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Dimensions</th>
                    <th className="px-4 py-3">Original Size</th>
                    <th className="px-4 py-3">Optimized</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {mediaData.items.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedMedia(item)}
                      className={`hover:bg-slate-50/80 cursor-pointer transition-colors ${
                        selectedMedia?.id === item.id ? 'bg-blue-50/50' : ''
                      }`}
                    >
                      <td className="px-4 py-2.5 flex items-center gap-2.5 font-medium text-slate-900">
                        {getFileIcon(item.kind)}
                        <span className="truncate max-w-[200px]" title={item.originalName}>
                          {item.originalName}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 uppercase text-[10px]">
                        {item.mimeType.split('/')[1] || item.kind}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">
                        {item.width && item.height ? `${item.width}×${item.height}` : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">{formatBytes(item.sizeBytes)}</td>
                      <td className="px-4 py-2.5 text-emerald-600 font-medium">
                        {item.optimizedBytes ? formatBytes(item.optimizedBytes) : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            copyUrlToClipboard(getMediaPublicUrl(item));
                          }}
                          className="p-1 hover:bg-slate-200 rounded-md text-slate-500"
                          title="Copy public URL"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Selected Media Detail Drawer */}
      {selectedMedia && (
        <div className="fixed inset-y-0 right-0 w-full sm:w-[450px] bg-white shadow-2xl border-l border-slate-200 z-50 flex flex-col overflow-y-auto">
          {/* Drawer Header */}
          <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/90 backdrop-blur-sm z-10">
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">Media Details</h3>
            <button
              onClick={() => setSelectedMedia(null)}
              className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 space-y-6 flex-1">
            {/* Image Preview with Interactive Focal Point */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Preview & Focal Point
              </span>
              <p className="text-[11px] text-slate-400">
                Click on the image to set the crop focus point for smart responsive rendering.
              </p>

              <div
                onClick={handleFocalPointClick}
                className="relative rounded-xl overflow-hidden border border-slate-200 cursor-crosshair group aspect-video flex items-center justify-center bg-slate-900"
                style={{ backgroundColor: selectedMedia.dominantColor || '#0f172a' }}
              >
                {selectedMedia.kind === 'IMAGE' || selectedMedia.kind === 'SVG' ? (
                  <img
                    src={getMediaPublicUrl(selectedMedia)}
                    alt={selectedMedia.alt || selectedMedia.fileName}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-white text-center">
                    {getFileIcon(selectedMedia.kind)}
                    <span className="text-xs font-semibold block mt-2">
                      {selectedMedia.fileName}
                    </span>
                  </div>
                )}

                {/* Focal point indicator */}
                {selectedMedia.kind === 'IMAGE' && (
                  <div
                    className="absolute w-6 h-6 border-2 border-white rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none shadow-lg flex items-center justify-center"
                    style={{
                      left: `${editFocalX * 100}%`,
                      top: `${editFocalY * 100}%`,
                    }}
                  >
                    <div className="w-1.5 h-1.5 bg-red-500 rounded-full" />
                  </div>
                )}
              </div>

              {selectedMedia.kind === 'IMAGE' && (
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    Focal X: {Math.round(editFocalX * 100)}% | Focal Y:{' '}
                    {Math.round(editFocalY * 100)}%
                  </span>
                  <button
                    onClick={() => {
                      setEditFocalX(0.5);
                      setEditFocalY(0.5);
                    }}
                    className="text-blue-600 hover:underline"
                  >
                    Reset Center
                  </button>
                </div>
              )}
            </div>

            {/* Quick URL copy bar */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Public URL
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={getMediaPublicUrl(selectedMedia)}
                  className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-600 font-mono truncate"
                />
                <button
                  onClick={() => copyUrlToClipboard(getMediaPublicUrl(selectedMedia))}
                  className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-xs cursor-pointer"
                >
                  {copiedUrl === getMediaPublicUrl(selectedMedia) ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Metadata Editor Form */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alt Text (SEO & Accessibility)
                </label>
                <input
                  type="text"
                  placeholder="Describe this image for screen readers and search engines..."
                  value={editAlt}
                  onChange={(e) => setEditAlt(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  placeholder="Optional title tooltip..."
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Caption
                </label>
                <textarea
                  rows={2}
                  placeholder="Visible caption when rendered in articles or galleries..."
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <button
                onClick={() => updateMetaMutation.mutate()}
                disabled={updateMetaMutation.isPending}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {updateMetaMutation.isPending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>Save Metadata Changes</span>
              </button>
            </div>

            {/* Generated Variants Details */}
            {selectedMedia.variants && selectedMedia.variants.length > 0 && (
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Generated Variants ({selectedMedia.variants.length})
                </span>
                <div className="space-y-1.5">
                  {selectedMedia.variants.map((v, i) => (
                    <div
                      key={i}
                      className="p-2 bg-slate-50 rounded-lg border border-slate-200/60 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-semibold uppercase text-slate-700">
                          {v.format}
                        </span>
                        <span className="text-slate-400">@{v.width}px</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-500">{formatBytes(v.bytes)}</span>
                        <a
                          href={v.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-500"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Danger Zone: Delete */}
            <div className="border-t border-slate-100 pt-4">
              <button
                onClick={() => {
                  if (confirm(`Permanently delete "${selectedMedia.originalName}"?`)) {
                    deleteMutation.mutate(selectedMedia.id);
                  }
                }}
                disabled={deleteMutation.isPending}
                className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors border border-rose-200 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Media File</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

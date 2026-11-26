'use client';
// apps/admin/src/components/editor/citc-editor.tsx

import React, { useState } from 'react';
import { CitcEditor as CoreCitcEditor, type CitcEditorProps } from '@citc/editor';
import { api } from '@/lib/api';
import { MediaLibraryModal } from '@/components/media/MediaLibraryModal';

export type { EditorProfile } from '@citc/editor';

export function CitcEditor(props: CitcEditorProps) {
  const [pickerCb, setPickerCb] = useState<((media: { id: string; url: string; alt?: string }) => void) | null>(null);

  const handleImageDrop = async (file: File): Promise<string | null> => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'editor');
      const res = await api.upload<{ data?: { url?: string }; url?: string }>('/admin/media/upload', formData);
      const item = res.data || res;
      return item.url || null;
    } catch {
      return null;
    }
  };

  return (
    <>
      <CoreCitcEditor
        {...props}
        onImageDrop={handleImageDrop}
        onOpenMediaPicker={(cb) => setPickerCb(() => cb)}
      />
      {pickerCb && (
        <MediaLibraryModal
          onClose={() => setPickerCb(null)}
          onSelect={(media) => {
            pickerCb({ id: media.id, url: media.url || '', alt: media.alt ?? undefined });
            setPickerCb(null);
          }}
        />
      )}
    </>
  );
}

// apps/admin/src/features/builder/idb-backup.ts
import type { SectionInstance } from '@citc/shared';

const DB_NAME = 'citc_builder_backups';
const STORE_NAME = 'drafts';

export interface DraftBackup {
  pageId: string;
  sections: SectionInstance[];
  version: number;
  savedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'pageId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveDraftBackup(pageId: string, sections: SectionInstance[], version: number) {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ pageId, sections, version, savedAt: Date.now() } satisfies DraftBackup);
  } catch {
    // ignore storage errors
  }
}

export async function loadDraftBackup(pageId: string): Promise<DraftBackup | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(pageId);
      req.onsuccess = () => resolve((req.result as DraftBackup | undefined) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function clearDraftBackup(pageId: string) {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(pageId);
  } catch {
    // ignore
  }
}


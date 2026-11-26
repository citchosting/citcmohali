// apps/admin/src/features/builder/store.ts
import { useSyncExternalStore } from 'react';
import {
  SECTION_DEFINITIONS,
  DEFAULT_SECTION_SETTINGS,
  type SectionInstance,
  type SectionSettings,
  type SectionType,
} from '@citc/shared';

export type BuilderDevice = 'mobile' | 'tablet' | 'laptop' | 'desktop' | 'wide';
export type SaveState = 'saved' | 'saving' | 'unsaved' | 'offline' | 'conflict';

export interface BuilderPageData {
  id: string;
  title: string;
  slug: string;
  isHomepage: boolean;
  status: 'DRAFT' | 'PUBLISHED' | 'SCHEDULED' | 'ARCHIVED';
  template: string;
  draft: SectionInstance[];
  sections: SectionInstance[];
  version?: number;
  siteUrl?: string;
  publishedAt?: string;
  scheduledAt?: string;
  revisions?: Array<{ id: string; createdAt: string; note?: string }>;
}

export interface BuilderState {
  page: BuilderPageData | null;
  sections: SectionInstance[];
  selectedId: string | null;
  hoveredId: string | null;
  device: BuilderDevice;
  dirty: boolean;
  saveState: SaveState;
  version: number;
  errors: Record<string, string[]>;
  past: SectionInstance[][];
  future: SectionInstance[][];
}

const MAX_UNDO = 100;
const UNDO_GROUP_MS = 500;

export function getByPath(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object') {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

export function setByPath(obj: Record<string, unknown>, path: string, value: unknown): Record<string, unknown> {
  const keys = path.split('.');
  const root = structuredClone(obj);
  let cur: Record<string, unknown> = root;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i]!;
    if (!cur[k] || typeof cur[k] !== 'object') {
      cur[k] = {};
    }
    cur = cur[k] as Record<string, unknown>;
  }
  const last = keys[keys.length - 1]!;
  cur[last] = value;
  return root;
}

class BuilderStore {
  private state: BuilderState = {
    page: null,
    sections: [],
    selectedId: null,
    hoveredId: null,
    device: 'desktop',
    dirty: false,
    saveState: 'saved',
    version: 0,
    errors: {},
    past: [],
    future: [],
  };

  private listeners = new Set<() => void>();
  private lastEditTime = 0;

  getState = (): BuilderState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private emit(next: Partial<BuilderState>) {
    this.state = { ...this.state, ...next };
    for (const l of this.listeners) l();
  }

  private commitSections(nextSections: SectionInstance[], groupable = false) {
    const now = Date.now();
    const shouldGroup = groupable && now - this.lastEditTime < UNDO_GROUP_MS && this.state.past.length > 0;
    this.lastEditTime = now;

    const nextPast = shouldGroup
      ? this.state.past
      : [...this.state.past.slice(-(MAX_UNDO - 1)), structuredClone(this.state.sections)];

    this.emit({
      sections: nextSections,
      past: nextPast,
      future: [],
      dirty: true,
      saveState: 'unsaved',
    });
  }

  init(page: BuilderPageData) {
    const initial = structuredClone((page.draft?.length ? page.draft : page.sections) || []);
    this.lastEditTime = 0;
    this.emit({
      page,
      sections: initial,
      selectedId: initial[0]?.id ?? null,
      hoveredId: null,
      dirty: false,
      saveState: 'saved',
      version: page.version ?? 0,
      past: [],
      future: [],
      errors: {},
    });
  }

  replaceSectionsFromRestore(sections: SectionInstance[]) {
    this.emit({
      sections: structuredClone(sections),
      dirty: true,
      saveState: 'unsaved',
    });
  }

  selectSection(id: string | null) {
    this.emit({ selectedId: id });
  }

  hoverSection(id: string | null) {
    this.emit({ hoveredId: id });
  }

  setDevice(device: BuilderDevice) {
    this.emit({ device });
  }

  setTitle(title: string) {
    if (!this.state.page) return;
    this.emit({
      page: { ...this.state.page, title },
      dirty: true,
      saveState: 'unsaved',
    });
  }

  addSection(type: SectionType, index?: number) {
    const def = SECTION_DEFINITIONS[type];
    const newSec: SectionInstance = {
      id: `sec_${type}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      variant: def?.variants?.[0]?.id || 'default',
      enabled: true,
      content: structuredClone((def?.defaultContent as Record<string, unknown>) || {}),
      settings: structuredClone(def?.defaultSettings || DEFAULT_SECTION_SETTINGS),
    };
    const next = [...this.state.sections];
    if (index !== undefined && index >= 0 && index <= next.length) {
      next.splice(index, 0, newSec);
    } else {
      next.push(newSec);
    }
    this.commitSections(next);
    this.emit({ selectedId: newSec.id });
    return newSec;
  }

  updateField(sectionId: string, path: string, value: unknown) {
    const next = this.state.sections.map((s) => {
      if (s.id !== sectionId) return s;
      return {
        ...s,
        content: setByPath((s.content as Record<string, unknown>) || {}, path, value),
      };
    });
    this.commitSections(next, true);
  }

  updateVariant(sectionId: string, variant: string) {
    const next = this.state.sections.map((s) => (s.id === sectionId ? { ...s, variant } : s));
    this.commitSections(next);
  }

  updateSettings(sectionId: string, patch: Partial<SectionSettings>) {
    const next = this.state.sections.map((s) =>
      s.id === sectionId ? { ...s, settings: { ...s.settings, ...patch } } : s,
    );
    this.commitSections(next, true);
  }

  moveSection(fromIndex: number, toIndex: number) {
    if (toIndex < 0 || toIndex >= this.state.sections.length || fromIndex === toIndex) return;
    const next = [...this.state.sections];
    const [moved] = next.splice(fromIndex, 1);
    if (!moved) return;
    next.splice(toIndex, 0, moved);
    this.commitSections(next);
  }

  duplicateSection(sectionId: string) {
    const idx = this.state.sections.findIndex((s) => s.id === sectionId);
    if (idx === -1) return;
    const src = this.state.sections[idx]!;
    const copy: SectionInstance = {
      ...structuredClone(src),
      id: `sec_${src.type}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    };
    const next = [...this.state.sections];
    next.splice(idx + 1, 0, copy);
    this.commitSections(next);
    this.emit({ selectedId: copy.id });
  }

  removeSection(sectionId: string) {
    const next = this.state.sections.filter((s) => s.id !== sectionId);
    this.commitSections(next);
    if (this.state.selectedId === sectionId) {
      this.emit({ selectedId: next[0]?.id ?? null });
    }
  }

  toggleVisibility(sectionId: string) {
    const next = this.state.sections.map((s) =>
      s.id === sectionId ? { ...s, enabled: !s.enabled } : s,
    );
    this.commitSections(next);
  }

  undo() {
    if (this.state.past.length === 0) return;
    const prev = this.state.past[this.state.past.length - 1]!;
    const nextPast = this.state.past.slice(0, -1);
    this.emit({
      sections: structuredClone(prev),
      past: nextPast,
      future: [structuredClone(this.state.sections), ...this.state.future],
      dirty: true,
      saveState: 'unsaved',
    });
  }

  redo() {
    if (this.state.future.length === 0) return;
    const next = this.state.future[0]!;
    const nextFuture = this.state.future.slice(1);
    this.emit({
      sections: structuredClone(next),
      past: [...this.state.past, structuredClone(this.state.sections)],
      future: nextFuture,
      dirty: true,
      saveState: 'unsaved',
    });
  }

  markSaving() {
    this.emit({ saveState: 'saving' });
  }

  markSaved(newVersion?: number) {
    this.emit({
      dirty: false,
      saveState: 'saved',
      version: newVersion ?? this.state.version + 1,
    });
  }

  markConflict() {
    this.emit({ saveState: 'conflict' });
  }

  markOffline() {
    this.emit({ saveState: 'offline' });
  }
}

export const builderStore = new BuilderStore();

export function useBuilderStore(): BuilderState {
  return useSyncExternalStore(builderStore.subscribe, builderStore.getState, builderStore.getState);
}


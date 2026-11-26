import { describe, it, expect, beforeEach } from 'vitest';
import { builderStore } from './store';

describe('Page Builder Store v3', () => {
  beforeEach(() => {
    builderStore.init({
      id: 'page-1',
      title: 'Home',
      slug: '',
      isHomepage: true,
      status: 'PUBLISHED',
      template: 'centre-homepage',
      draft: [],
      sections: [],
      version: 1,
    });
  });

  it('adds, duplicates, moves, toggles visibility, and removes sections', () => {
    const s1 = builderStore.addSection('hero');
    const s2 = builderStore.addSection('faq');
    expect(builderStore.getState().sections).toHaveLength(2);

    builderStore.duplicateSection(s1.id);
    expect(builderStore.getState().sections).toHaveLength(3);

    builderStore.moveSection(0, 2);
    expect(builderStore.getState().sections[2]?.id).toBe(s1.id);

    builderStore.toggleVisibility(s2.id);
    const found = builderStore.getState().sections.find((s) => s.id === s2.id);
    expect(found?.enabled).toBe(false);

    builderStore.removeSection(s2.id);
    expect(builderStore.getState().sections).toHaveLength(2);
  });

  it('supports undo and redo', () => {
    builderStore.addSection('hero');
    expect(builderStore.getState().sections).toHaveLength(1);
    builderStore.undo();
    expect(builderStore.getState().sections).toHaveLength(0);
    builderStore.redo();
    expect(builderStore.getState().sections).toHaveLength(1);
  });
});


import { describe, expect, it } from 'vitest';
import { resolveHomeSectionOrder, HOME_FIXED_SECTION_KEYS } from '@/lib/homepage/section-order';
import type { PageSection } from '@/lib/page-builder/types';

const customSection = { id: 'section-1', type: 'rich-text', hidden: false, style: {}, content: {} } as unknown as PageSection;

describe('resolveHomeSectionOrder', () => {
  it('defaults to the historical fixed-block order when nothing is saved yet', () => {
    const resolved = resolveHomeSectionOrder(undefined, []);
    expect(resolved).toEqual([...HOME_FIXED_SECTION_KEYS]);
  });

  it('preserves a saved order exactly, custom sections included', () => {
    const saved = ['hero', 'recommendedModels', 'categories', 'serviceSupport', 'news', 'testimonials', customSection.id];
    expect(resolveHomeSectionOrder(saved, [customSection])).toEqual(saved);
  });

  it('appends a custom section missing from a stale saved order, instead of dropping it', () => {
    const staleSaved = [...HOME_FIXED_SECTION_KEYS];
    expect(resolveHomeSectionOrder(staleSaved, [customSection])).toEqual([...HOME_FIXED_SECTION_KEYS, customSection.id]);
  });

  it('drops an id from a saved order that no longer exists (a deleted custom section)', () => {
    const saved = [...HOME_FIXED_SECTION_KEYS, 'deleted-section-id'];
    expect(resolveHomeSectionOrder(saved, [])).toEqual([...HOME_FIXED_SECTION_KEYS]);
  });
});

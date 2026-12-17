import { describe, expect, it } from 'vitest';
import { resolveServiceSectionOrder, SERVICE_FIXED_SECTION_KEYS } from '@/lib/service-page/section-order';
import type { PageSection } from '@/lib/page-builder/types';

const customSection = { id: 'section-1', type: 'rich-text', hidden: false, style: {}, content: {} } as unknown as PageSection;

describe('resolveServiceSectionOrder', () => {
  it('defaults to the historical fixed-block order when nothing is saved yet', () => {
    expect(resolveServiceSectionOrder(undefined, [])).toEqual([...SERVICE_FIXED_SECTION_KEYS]);
  });

  it('preserves a saved order exactly, custom sections included', () => {
    const saved = ['hero', 'branchOffices', 'featureCards', customSection.id, 'faq'];
    expect(resolveServiceSectionOrder(saved, [customSection])).toEqual(saved);
  });

  it('appends a custom section missing from a stale saved order, instead of dropping it', () => {
    const staleSaved = [...SERVICE_FIXED_SECTION_KEYS];
    expect(resolveServiceSectionOrder(staleSaved, [customSection])).toEqual([...SERVICE_FIXED_SECTION_KEYS, customSection.id]);
  });

  it('drops an id from a saved order that no longer exists (a deleted custom section)', () => {
    const saved = [...SERVICE_FIXED_SECTION_KEYS, 'deleted-section-id'];
    expect(resolveServiceSectionOrder(saved, [])).toEqual([...SERVICE_FIXED_SECTION_KEYS]);
  });
});

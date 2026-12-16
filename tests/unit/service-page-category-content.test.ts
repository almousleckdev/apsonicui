import { describe, expect, it } from 'vitest';
import { addManual, contentFor, removeManual, resolveManual, setContentFor } from '@/lib/service-page/category-content';
import type { ServiceCategoryContentMap, ServiceManualItem } from '@/lib/types/service-page';

describe('contentFor / setContentFor', () => {
  it('returns empty content for a category with no entry, and keys writes by numeric id as a string', () => {
    const empty: ServiceCategoryContentMap = {};
    expect(contentFor(empty, 42)).toEqual({ manuals: [], videos: [] });
    const updated = setContentFor(empty, 42, { manuals: [], videos: [] });
    expect(Object.keys(updated)).toEqual(['42']);
  });
});

describe('manual edits', () => {
  it('adds and removes by id', () => {
    const withOne = addManual({ manuals: [], videos: [] });
    expect(withOne.manuals).toHaveLength(1);
    expect(removeManual(withOne, withOne.manuals[0].id).manuals).toHaveLength(0);
  });
});

describe('resolveManual', () => {
  it('falls back to English when Chinese is blank', () => {
    const manual: ServiceManualItem = { id: 'm1', titleEn: 'EN', titleZh: '  ', pdfUrl: '/uploads/x.pdf' };
    expect(resolveManual(manual, 'zh')).toEqual({ title: 'EN', description: '' });
  });
});

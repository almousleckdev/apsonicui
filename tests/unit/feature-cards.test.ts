import { describe, expect, it } from 'vitest';
import { addCard, createEmptyCard, duplicateCategoryIds, isServiceCategory, moveCard, removeCard, resolveFeatureCards } from '@/lib/service-page/feature-cards';
import type { CategoryItem } from '@/services/category';

describe('createEmptyCard', () => {
  it('seeds the given category id with empty copy fields', () => {
    const card = createEmptyCard(7);
    expect(card.categoryId).toBe(7);
    expect(card.descriptionEn).toBe('');
    expect(card.ctaTextEn).toBe('');
    expect(card.id).toBeTruthy();
  });
});

describe('addCard / removeCard / moveCard', () => {
  it('appends, removes by id, and swaps adjacent cards', () => {
    const a = createEmptyCard(1);
    const b = createEmptyCard(2);
    const added = addCard([a], b);
    expect(added).toEqual([a, b]);
    expect(removeCard(added, a.id)).toEqual([b]);
    expect(moveCard(added, b.id, 'up').map((c) => c.id)).toEqual([b.id, a.id]);
    expect(moveCard(added, a.id, 'up')).toBe(added); // already first: no-op, same reference
  });
});

describe('duplicateCategoryIds', () => {
  it('reports ids used by more than one card, and nothing when all are unique', () => {
    const cards = [createEmptyCard(1), createEmptyCard(2), createEmptyCard(1)];
    expect(duplicateCategoryIds(cards)).toEqual(new Set([1]));
    expect(duplicateCategoryIds([createEmptyCard(1), createEmptyCard(2)])).toEqual(new Set());
  });
});

describe('resolveFeatureCards', () => {
  const categories: CategoryItem[] = [
    { id: 7, slug: 'underbone', nameEn: 'Underbone', nameZh: '弯梁车', imageUrl: '/u.png', parentType: 'two-wheeler', brand: 'apsonic', displayOrder: 0, active: true },
    { id: 9, slug: 'retired', nameEn: 'Retired', parentType: 'two-wheeler', brand: 'apsonic', displayOrder: 1, active: false },
  ];

  it('resolves title/image/href from the matching category, in the visitor locale', () => {
    const card = { id: 'c1', categoryId: 7, descriptionEn: 'd', ctaTextEn: 'View' };
    const [resolved] = resolveFeatureCards([card], categories, 'zh');
    expect(resolved).toEqual({ id: 'c1', title: '弯梁车', description: 'd', ctaText: 'View', image: '/u.png', href: '/services/underbone' });
  });

  it('drops a card whose category is missing or inactive', () => {
    const missing = { id: 'c2', categoryId: 999, descriptionEn: 'd', ctaTextEn: 'View' };
    const inactive = { id: 'c3', categoryId: 9, descriptionEn: 'd', ctaTextEn: 'View' };
    expect(resolveFeatureCards([missing, inactive], categories, 'en')).toEqual([]);
  });

  it('drops a card whose category is active but was moved out of service scope (e.g. to atv)', () => {
    const outOfScope: CategoryItem[] = [
      { id: 11, slug: 'quad', nameEn: 'Quad', parentType: 'atv', brand: 'apsonic', displayOrder: 0, active: true },
    ];
    const card = { id: 'c4', categoryId: 11, descriptionEn: 'd', ctaTextEn: 'View' };
    expect(resolveFeatureCards([card], outOfScope, 'en')).toEqual([]);
  });
});

describe('isServiceCategory', () => {
  it('accepts an active two-wheeler or three-wheeler category, rejects everything else', () => {
    expect(isServiceCategory({ active: true, parentType: 'two-wheeler' })).toBe(true);
    expect(isServiceCategory({ active: true, parentType: 'three-wheeler' })).toBe(true);
    expect(isServiceCategory({ active: false, parentType: 'two-wheeler' })).toBe(false);
    expect(isServiceCategory({ active: true, parentType: 'atv' })).toBe(false);
    expect(isServiceCategory({ active: true, parentType: undefined })).toBe(false);
  });
});

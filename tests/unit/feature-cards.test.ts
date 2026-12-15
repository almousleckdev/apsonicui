import { describe, expect, it } from 'vitest';
import { addCard, createEmptyCard, duplicateCategoryIds, moveCard, removeCard } from '@/lib/service-page/feature-cards';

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

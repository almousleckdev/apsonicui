import type { ServiceFeatureCard } from '@/lib/types/service-page';

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now());
}

export function createEmptyCard(categoryId: number): ServiceFeatureCard {
  return { id: newId(), categoryId, descriptionEn: '', ctaTextEn: '' };
}

export function addCard(cards: ServiceFeatureCard[], card: ServiceFeatureCard = createEmptyCard(0)): ServiceFeatureCard[] {
  return [...cards, card];
}

export function removeCard(cards: ServiceFeatureCard[], id: string): ServiceFeatureCard[] {
  return cards.filter((c) => c.id !== id);
}

export function moveCard(cards: ServiceFeatureCard[], id: string, direction: 'up' | 'down'): ServiceFeatureCard[] {
  const delta = direction === 'up' ? -1 : 1;
  const from = cards.findIndex((c) => c.id === id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= cards.length) return cards;
  const next = [...cards];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** Category ids used by more than one card, so the admin editor can flag the duplicates inline. */
export function duplicateCategoryIds(cards: ServiceFeatureCard[]): Set<number> {
  const seen = new Set<number>();
  const duplicates = new Set<number>();
  for (const card of cards) {
    if (seen.has(card.categoryId)) duplicates.add(card.categoryId);
    seen.add(card.categoryId);
  }
  return duplicates;
}

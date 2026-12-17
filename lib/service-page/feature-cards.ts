import type { ServiceFeatureCard } from '@/lib/types/service-page';
import type { CategoryItem } from '@/services/category';

/**
 * A client-only placeholder id — deliberately non-numeric (prefixed), since the backend's real ids
 * are plain numeric strings; the save mapping relies on that to tell "new" rows (sent with no id, so
 * the backend creates one) apart from existing ones (sent with their id, to update).
 */
function newId(): string {
  const unique = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now());
  return `new-${unique}`;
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

const SERVICE_PARENT_TYPES = new Set(['two-wheeler', 'three-wheeler']);

/** The Services section only covers two-wheeler and three-wheeler categories, matching the picker's scope. */
export function isServiceCategory(category: Pick<CategoryItem, 'active' | 'parentType'>): boolean {
  return category.active && SERVICE_PARENT_TYPES.has(category.parentType ?? '');
}

type FeatureCardLocale = 'en' | 'fr' | 'zh';

/** Text for the visitor's language, falling back to English when blank or missing. */
function pick(byLocale: Record<FeatureCardLocale, string | undefined>, locale: string): string {
  const wanted = (['en', 'fr', 'zh'] as const).includes(locale as FeatureCardLocale) ? (locale as FeatureCardLocale) : 'en';
  return (byLocale[wanted] ?? '').trim() || (byLocale.en ?? '').trim();
}

export interface ResolvedFeatureCard {
  id: string;
  title: string;
  description: string;
  ctaText: string;
  image: string;
  href: string;
}

/**
 * Resolves each card's title, image and link from its live category, dropping any card whose
 * category was deleted or deactivated since the card was created.
 */
export function resolveFeatureCards(cards: ServiceFeatureCard[], categories: CategoryItem[], locale: string): ResolvedFeatureCard[] {
  const byId = new Map(categories.filter(isServiceCategory).map((c) => [c.id, c]));
  const resolved: ResolvedFeatureCard[] = [];
  for (const card of cards) {
    const category = byId.get(card.categoryId);
    if (!category) continue;
    resolved.push({
      id: card.id,
      title: pick({ en: category.nameEn, fr: category.nameFr, zh: category.nameZh }, locale),
      description: pick({ en: card.descriptionEn, fr: card.descriptionFr, zh: card.descriptionZh }, locale),
      ctaText: pick({ en: card.ctaTextEn, fr: card.ctaTextFr, zh: card.ctaTextZh }, locale),
      image: category.imageUrl ?? '',
      href: `/services/${category.slug}`,
    });
  }
  return resolved;
}

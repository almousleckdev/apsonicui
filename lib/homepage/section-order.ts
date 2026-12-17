import { resolveSectionOrder } from '@/lib/page-builder/section-order';
import type { PageSection } from '@/lib/page-builder/types';

/** Every built-in homepage block, in their historical (pre-reorder) display order. */
export const HOME_FIXED_SECTION_KEYS = ['hero', 'recommendedModels', 'categories', 'serviceSupport', 'testimonials', 'news'] as const;
export type HomeFixedSectionKey = (typeof HOME_FIXED_SECTION_KEYS)[number];

/**
 * Reconciles a saved section order against the fixed keys and the current custom sections, so a
 * missing or stale order (an older save, a custom section added or removed since) never drops or
 * duplicates a row. Used by both the admin editor and the public homepage, so they always agree.
 */
export function resolveHomeSectionOrder(order: string[] | undefined, customSections: PageSection[]): string[] {
  return resolveSectionOrder(order, HOME_FIXED_SECTION_KEYS, customSections);
}

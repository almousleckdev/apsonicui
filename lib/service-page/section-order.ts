import { resolveSectionOrder } from '@/lib/page-builder/section-order';
import type { PageSection } from '@/lib/page-builder/types';

/** Every built-in /services block, in their historical (pre-reorder) display order. */
export const SERVICE_FIXED_SECTION_KEYS = ['hero', 'featureCards', 'branchOffices', 'faq'] as const;
export type ServiceFixedSectionKey = (typeof SERVICE_FIXED_SECTION_KEYS)[number];

/**
 * Reconciles a saved section order against the fixed keys and the current custom sections, so a
 * missing or stale order (an older save, a custom section added or removed since) never drops or
 * duplicates a row. Used by both the admin editor and the public /services page, so they always agree.
 */
export function resolveServiceSectionOrder(order: string[] | undefined, customSections: PageSection[]): string[] {
  return resolveSectionOrder(order, SERVICE_FIXED_SECTION_KEYS, customSections);
}

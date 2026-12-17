import type { PageSection } from './types';

/**
 * Reconciles a saved display order (fixed-block keys and custom-section ids, interleaved) against the
 * fixed blocks that actually exist and the custom sections currently saved. A stale order — missing a
 * key, carrying a deleted section's id, or saved before a key existed — never drops or duplicates a row:
 * anything still valid keeps its saved position, and anything missing is appended, fixed blocks first.
 */
export function resolveSectionOrder(order: string[] | undefined, fixedKeys: readonly string[], customSections: PageSection[]): string[] {
  const customIds = new Set(customSections.map((s) => s.id));
  const fixed = new Set(fixedKeys);
  const seen = new Set<string>();
  const resolved: string[] = [];
  for (const id of order ?? []) {
    if (seen.has(id) || !(fixed.has(id) || customIds.has(id))) continue;
    resolved.push(id);
    seen.add(id);
  }
  for (const key of fixedKeys) {
    if (!seen.has(key)) { resolved.push(key); seen.add(key); }
  }
  for (const section of customSections) {
    if (!seen.has(section.id)) { resolved.push(section.id); seen.add(section.id); }
  }
  return resolved;
}

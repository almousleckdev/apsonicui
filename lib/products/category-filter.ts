import type { CategoryItem } from '@/services/category';
import type { ProductFilters } from '@/lib/types/products';

/** The part of a category the catalogue needs; every field but the slug may be missing on older records. */
export type CatalogCategory = Pick<CategoryItem, 'slug' | 'name' | 'nameEn' | 'nameFr' | 'nameZh' | 'parentType'>;

/** Addresses used by older menus, for a brand and a type at once. They are not category slugs of their own. */
const LEGACY_LINKS: Record<string, ProductFilters> = {
  'pro-street': { type: 'street', brand: 'apsonic-pro' },
  'pro-offroad': { type: 'offroad', brand: 'apsonic-pro' },
  'emoto-tricycle': { type: 'tricycle', brand: 'apsonic-emoto' },
};

export function filtersFromSearchParams(params: Pick<URLSearchParams, 'get'>): ProductFilters {
  const category = params.get('category')?.trim().toLowerCase();
  const brand = params.get('brand')?.trim().toLowerCase();
  return {
    ...(category ? (LEGACY_LINKS[category] ?? { type: category }) : {}),
    ...(brand ? { brand } : {}),
  };
}

/**
 * The category slugs a chosen type stands for. A type is either one category ("scooter") or a whole group of the
 * Products menu ("two-wheeler"), which is what the phone menu links to. A category wins when both share a name.
 */
export function slugsForType(type: string, categories: CatalogCategory[]): string[] {
  if (categories.some((c) => c.slug === type)) return [type];
  const inGroup = categories.filter((c) => c.parentType?.toLowerCase() === type).map((c) => c.slug);
  return inGroup.length > 0 ? inGroup : [type];
}

/** The category's name in the visitor's language as entered in the admin, or undefined when it is not known. */
export function categoryName(slug: string, categories: CatalogCategory[], locale: string): string | undefined {
  const c = categories.find((item) => item.slug === slug);
  if (!c) return undefined;
  const wanted = locale === 'zh' ? c.nameZh : locale === 'fr' ? c.nameFr : c.nameEn;
  return wanted?.trim() || c.nameEn?.trim() || c.name?.trim() || undefined;
}

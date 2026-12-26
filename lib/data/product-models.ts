import type { ProductModel, ProductFilters } from '@/lib/types/products';
import type { ProductListItem } from '@/services/product';
import { slugsForType, type CatalogCategory } from '@/lib/products/category-filter';

/** The backend's product list shape, mapped to what the catalog grid/filters expect. */
export const mapProductListItemsToModels = (items: ProductListItem[]): ProductModel[] =>
  items.map((p) => ({
    id: p.slug || String(p.id),
    model: p.model,
    brand: p.brand || 'apsonic',
    category: p.categorySlug || p.category?.toLowerCase() || 'street',
    displacement: p.displacement,
    image: p.image || '/categories/弯梁车/AP110-A PLUS(白).png',
    brandId: p.brand || 'apsonic',
  }));

/** Engine sizes that exist in the given products, smallest first. Products without one (0) are left out. */
export const getAvailableDisplacements = (products: ProductModel[]): number[] =>
  Array.from(new Set(products.map((p) => p.displacement).filter((d): d is number => typeof d === 'number' && d > 0)))
    .sort((a, b) => a - b);

export const filterProducts = (
  products: ProductModel[],
  filters: ProductFilters,
  categories: CatalogCategory[] = []
): ProductModel[] => {
  const slugs = filters.type ? slugsForType(filters.type, categories) : null;
  const q = filters.search?.trim().toLowerCase();

  return products.filter((p) => {
    if (slugs && !slugs.includes(p.category)) return false;
    if (filters.brand && p.brand.toLowerCase() !== filters.brand) return false;
    if (filters.displacement && p.displacement !== filters.displacement) return false;
    if (q && !p.model.toLowerCase().includes(q) && !p.brand.toLowerCase().includes(q)) return false;
    return true;
  });
};

export const groupProductsByCategory = (products: ProductModel[]) => {
  return products.reduce((acc, p) => {
    acc[p.category] = acc[p.category] || [];
    acc[p.category].push(p);
    return acc;
  }, {} as Record<string, ProductModel[]>);
};

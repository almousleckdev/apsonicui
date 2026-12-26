import { describe, expect, it } from 'vitest';
import { filterProducts, getAvailableDisplacements } from '@/lib/data/product-models';
import { categoryName, filtersFromSearchParams, slugsForType } from '@/lib/products/category-filter';
import type { ProductModel } from '@/lib/types/products';

const product = (model: string, category: string, displacement?: number, brand = 'apsonic'): ProductModel =>
  ({ id: model, model, category, displacement, brand, brandId: brand, image: '/x.png' });

const products = [
  product('AP110-3', 'underbone', 110),
  product('AP250', 'street', 250),
  product('AP125T', 'scooter', 125),
  product('AP150ZH-200', 'tricycle', 200),
  product('PRO-1', 'street', 250, 'apsonic-pro'),
  product('AP28HP', 'tricycle', 0),
];
const categories = [
  { slug: 'underbone', nameEn: 'Underbone', nameZh: '弯梁车', parentType: 'two-wheeler' },
  { slug: 'street', nameEn: 'Street', parentType: 'two-wheeler' },
  { slug: 'scooter', nameEn: 'Scooter', parentType: 'two-wheeler' },
  { slug: 'tricycle', nameEn: 'Tricycle', parentType: 'three-wheeler' },
  { slug: 'atv', nameEn: 'ATV', parentType: 'atv' },
];
const models = (query: string) =>
  filterProducts(products, filtersFromSearchParams(new URLSearchParams(query)), categories).map((p) => p.model);

describe('catalogue filters', () => {
  it('shows everything without a filter', () => expect(models('')).toHaveLength(products.length));
  it('filters by category', () => expect(models('category=scooter')).toEqual(['AP125T']));
  it('filters by a whole menu group, as the phone menu links do', () => {
    expect(models('category=two-wheeler')).toEqual(['AP110-3', 'AP250', 'AP125T', 'PRO-1']);
    expect(models('category=three-wheeler')).toEqual(['AP150ZH-200', 'AP28HP']);
  });
  it('filters by brand', () => expect(models('brand=apsonic-pro')).toEqual(['PRO-1']));
  it('understands the addresses of older menus', () => expect(models('category=pro-street')).toEqual(['PRO-1']));
  it('combines type and engine size', () =>
    expect(filterProducts(products, { type: 'street', displacement: 250, brand: 'apsonic' }, categories).map((p) => p.model)).toEqual(['AP250']));
  it('returns nothing, not everything, for an unknown type', () => expect(models('category=nope')).toEqual([]));
  it('prefers a category over a group of the same name', () => expect(slugsForType('atv', categories)).toEqual(['atv']));
  it('lists real engine sizes only', () => expect(getAvailableDisplacements(products)).toEqual([110, 125, 200, 250]));
  it('names a category in the visitor language, else in English', () => {
    expect(categoryName('underbone', categories, 'zh')).toBe('弯梁车');
    expect(categoryName('street', categories, 'zh')).toBe('Street');
  });
});

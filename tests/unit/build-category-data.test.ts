import { describe, expect, it } from 'vitest';
import { buildCategoryDataMap } from '@/lib/service/build-category-data';
import type { CategoryItem } from '@/services/category';
import type { ServiceCategoryContentMap } from '@/lib/types/service-page';

const categories: CategoryItem[] = [
  { id: 7, slug: 'underbone', nameEn: 'Underbone', nameZh: '弯梁车', parentType: 'two-wheeler', brand: 'apsonic', displayOrder: 0, active: true },
];

describe('buildCategoryDataMap', () => {
  it('keys the result by category slug and resolves the title to the visitor locale', () => {
    const map = buildCategoryDataMap(categories, {}, { underbone: [{ image: '/uploads/a.jpg' } as never] }, 'zh', '/fallback.jpg');
    expect(map.underbone.title).toBe('弯梁车');
    expect(map.underbone.images).toEqual(['/uploads/a.jpg']);
    expect(map.underbone.manuals).toEqual([]);
    expect(map.underbone.videos).toEqual([]);
  });

  it('falls back to the given image when the category has no products, and never divides by zero for manual thumbnails', () => {
    const content: ServiceCategoryContentMap = { '7': { manuals: [{ id: 'm1', titleEn: 'Manual', pdfUrl: '/x.pdf' }], videos: [] } };
    const map = buildCategoryDataMap(categories, content, { underbone: [] }, 'en', '/fallback.jpg');
    expect(map.underbone.images).toEqual([]);
    expect(map.underbone.manuals[0].imageUrl).toBe('/fallback.jpg');
  });

  it('cycles gallery images across manual thumbnails by index when products exist', () => {
    const content: ServiceCategoryContentMap = {
      '7': { manuals: [{ id: 'm1', titleEn: 'A', pdfUrl: '/a.pdf' }, { id: 'm2', titleEn: 'B', pdfUrl: '/b.pdf' }], videos: [] },
    };
    const products = { underbone: [{ image: '/one.jpg' }, { image: '/two.jpg' }] as never };
    const map = buildCategoryDataMap(categories, content, products, 'en', '/fallback.jpg');
    expect(map.underbone.manuals.map((m) => m.imageUrl)).toEqual(['/one.jpg', '/two.jpg']);
  });

  it('drops products with no image instead of turning them into blank gallery entries', () => {
    const products = { underbone: [{ image: '/one.jpg' }, { image: '' }, { image: undefined }] as never };
    const map = buildCategoryDataMap(categories, {}, products, 'en', '/fallback.jpg');
    expect(map.underbone.images).toEqual(['/one.jpg']);
  });
});

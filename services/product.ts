import { unwrapList } from '@/lib/api/unwrap-list';
import type { PageResponse } from '@/lib/types/api';
import type { PageSection } from '@/lib/page-builder/types';
import { ApiError, apiClient } from './api-client';

/**
 * Busts the public site's cached product fetches right after an admin save, so a visitor
 * doesn't keep seeing the pre-edit (or still-default) content for the rest of the fetch's
 * revalidate window. Best-effort: a failure here must never fail the save itself.
 */
async function revalidateProductTags(tags: string[]): Promise<void> {
  try {
    await fetch('/api/revalidate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-revalidate-secret': process.env.NEXT_PUBLIC_REVALIDATE_SECRET || 'dev-revalidate-secret',
      },
      body: JSON.stringify({ tags }),
    });
  } catch {
    // Best-effort — the page still updates on its own once the normal revalidate window elapses.
  }
}

export interface ProductListItem {
  id: number;
  slug: string;
  model: string;
  brand: string;
  category: string;
  categorySlug: string;
  displacement?: number;
  image: string;
  featured: boolean;
  active: boolean;
  displayOrder: number;
  viewsCount: number;
}

export interface ProductColorPayload {
  id?: number;
  colorName: string;
  hexCode: string;
  imageUrl: string;
  displayOrder?: number;
}

export interface ProductSpecBannerPayload {
  id?: number;
  imageUrl: string;
  title?: string;
  titleFr?: string;
  titleZh?: string;
  description?: string;
  descriptionFr?: string;
  descriptionZh?: string;
  metricLabel?: string;
  metricValue?: string;
  metricUnit?: string;
  displayOrder?: number;
}

export interface ProductPerformanceCardPayload {
  id?: number;
  imageUrl: string;
  label?: string;
  labelFr?: string;
  labelZh?: string;
  highlight?: string;
  highlightFr?: string;
  highlightZh?: string;
  note?: string;
  noteFr?: string;
  noteZh?: string;
  displayOrder?: number;
}

export interface ProductSpecPayload {
  id?: number;
  specKey: string;
  specValue: string;
  specGroup?: string;
  unit?: string;
  isKeyMetric?: boolean;
  displayOrder?: number;
}

export interface ProductReviewPayload {
  id?: number;
  authorName: string;
  rating: number;
  comment: string;
  reviewDate?: string;
}

export interface ProductDetailItem {
  id: number;
  slug: string;
  modelName: string;
  modelNameFr?: string;
  modelNameZh?: string;
  brand: string;
  categorySlug: string;
  categoryName: string;
  displacement?: number;
  coverImageUrl: string;
  heroImageUrl?: string;
  performanceImageUrl?: string;
  performanceTitle?: string;
  performanceTitleFr?: string;
  performanceTitleZh?: string;
  performanceSubtitle?: string;
  performanceSubtitleFr?: string;
  performanceSubtitleZh?: string;
  storyTitle?: string;
  storyTitleFr?: string;
  storyTitleZh?: string;
  storyDescription?: string;
  storyDescriptionFr?: string;
  storyDescriptionZh?: string;
  storyBackgroundImage?: string;
  aestheticTitle?: string;
  aestheticTitleFr?: string;
  aestheticTitleZh?: string;
  aestheticSubtitle?: string;
  aestheticSubtitleFr?: string;
  aestheticSubtitleZh?: string;
  aestheticBgImage?: string;
  aestheticImages?: string[];
  featured: boolean;
  active: boolean;
  displayOrder: number;
  viewsCount: number;
  colors: ProductColorPayload[];
  specBanners: ProductSpecBannerPayload[];
  performanceCards: ProductPerformanceCardPayload[];
  specs: ProductSpecPayload[];
  reviews: ProductReviewPayload[];
  customSections?: PageSection[];
}

export interface CreateProductPayload {
  slug?: string;
  modelName: string;
  modelNameFr?: string;
  modelNameZh?: string;
  categoryId: number;
  brand?: string;
  displacement?: number;
  coverImageUrl: string;
  heroImageUrl?: string;
  performanceImageUrl?: string;
  performanceTitle?: string;
  performanceTitleFr?: string;
  performanceTitleZh?: string;
  performanceSubtitle?: string;
  performanceSubtitleFr?: string;
  performanceSubtitleZh?: string;
  storyTitle?: string;
  storyTitleFr?: string;
  storyTitleZh?: string;
  storyDescription?: string;
  storyDescriptionFr?: string;
  storyDescriptionZh?: string;
  storyBackgroundImage?: string;
  aestheticTitle?: string;
  aestheticTitleFr?: string;
  aestheticTitleZh?: string;
  aestheticSubtitle?: string;
  aestheticSubtitleFr?: string;
  aestheticSubtitleZh?: string;
  aestheticBgImage?: string;
  aestheticImages?: string[];
  featured?: boolean;
  active?: boolean;
  displayOrder?: number;
  colors?: ProductColorPayload[];
  specBanners?: ProductSpecBannerPayload[];
  performanceCards?: ProductPerformanceCardPayload[];
  specs?: ProductSpecPayload[];
  reviews?: ProductReviewPayload[];
  customSections?: PageSection[];
}

export const productService = {
  async getProducts(params?: {
    category?: string;
    displacement?: number;
    brand?: string;
    search?: string;
    page?: number;
    size?: number;
  }): Promise<ProductListItem[]> {
    try {
      const q = new URLSearchParams();
      if (params?.category) q.set('category', params.category);
      if (params?.displacement) q.set('displacement', String(params.displacement));
      if (params?.brand) q.set('brand', params.brand);
      if (params?.search) q.set('search', params.search);
      if (params?.size) q.set('size', String(params.size));

      const res = await apiClient<PageResponse<ProductListItem> | ProductListItem[]>(`/products?${q.toString()}`, {
        method: 'GET',
        requiresAuth: false,
        silent: true,
        next: { revalidate: 120, tags: ['products'] },
      });
      return unwrapList(res.data);
    } catch {
      return [];
    }
  },

  async getFeaturedProducts(): Promise<ProductListItem[]> {
    try {
      const res = await apiClient<ProductListItem[]>('/products/featured', {
        method: 'GET',
        requiresAuth: false,
        silent: true,
        next: { revalidate: 120, tags: ['products'] },
      });
      return res.data || [];
    } catch {
      return [];
    }
  },

  async getDisplacements(): Promise<number[]> {
    try {
      const res = await apiClient<number[]>('/products/displacements', {
        method: 'GET',
        requiresAuth: false,
        silent: true,
        next: { revalidate: 300 },
      });
      return res.data || [];
    } catch {
      return [];
    }
  },

  async getProductDetail(idOrSlug: string, locale: string = 'en'): Promise<ProductDetailItem | null> {
    try {
      const res = await apiClient<ProductDetailItem>(`/products/${idOrSlug}?locale=${locale}`, {
        method: 'GET',
        requiresAuth: false,
        silent: true,
        next: { revalidate: 120, tags: ['products', `product-${idOrSlug}`] },
      });
      return res.data || null;
    } catch (error) {
      // Only "no such product" is an answer; an unreachable backend must not turn every product into a 404.
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },

  async incrementViews(id: string): Promise<void> {
    try {
      await apiClient<void>(`/products/${id}/views`, {
        method: 'POST',
        requiresAuth: false,
        silent: true,
      });
    } catch {
      // View counting is best-effort; a failure here must never affect the page itself.
    }
  },

  async getAdminProductDetail(id: string): Promise<ProductDetailItem | null> {
    try {
      const res = await apiClient<ProductDetailItem>(`/admin/products/${id}`, {
        method: 'GET',
        requiresAuth: true,
        silent: true,
      });
      return res.data || null;
    } catch {
      return null;
    }
  },

  async getAdminProducts(params?: { category?: string; brand?: string; search?: string }): Promise<ProductListItem[]> {
    const q = new URLSearchParams({ size: '100' });
    if (params?.category) q.set('category', params.category);
    if (params?.brand) q.set('brand', params.brand);
    if (params?.search) q.set('search', params.search);

    const res = await apiClient<PageResponse<ProductListItem> | ProductListItem[]>(`/admin/products?${q.toString()}`, {
      method: 'GET',
      requiresAuth: true,
    });
    return unwrapList(res.data);
  },

  async createProduct(payload: CreateProductPayload): Promise<ProductDetailItem> {
    const res = await apiClient<ProductDetailItem>('/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
      requiresAuth: true,
    });
    await revalidateProductTags(['products', `product-${res.data.slug}`]);
    return res.data;
  },

  async updateProduct(id: number | string, payload: Partial<CreateProductPayload>): Promise<ProductDetailItem> {
    const res = await apiClient<ProductDetailItem>(`/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
      requiresAuth: true,
    });
    await revalidateProductTags(['products', `product-${id}`, `product-${res.data.slug}`]);
    return res.data;
  },

  async deleteProduct(id: number | string): Promise<void> {
    await apiClient<void>(`/admin/products/${id}`, { method: 'DELETE', requiresAuth: true });
    await revalidateProductTags(['products', `product-${id}`]);
  },

  async toggleActive(id: number | string, active?: boolean): Promise<ProductDetailItem> {
    const query = active !== undefined ? `?active=${active}` : '';
    const res = await apiClient<ProductDetailItem>(`/admin/products/${id}/toggle-active${query}`, {
      method: 'PATCH',
      requiresAuth: true,
    });
    await revalidateProductTags(['products', `product-${id}`, `product-${res.data.slug}`]);
    return res.data;
  },

  async toggleFeatured(id: number | string, featured?: boolean): Promise<ProductDetailItem> {
    const query = featured !== undefined ? `?featured=${featured}` : '';
    const res = await apiClient<ProductDetailItem>(`/admin/products/${id}/toggle-featured${query}`, {
      method: 'PATCH',
      requiresAuth: true,
    });
    await revalidateProductTags(['products', `product-${id}`, `product-${res.data.slug}`]);
    return res.data;
  },
};

import { contentFor, resolveManual, resolveVideo } from '@/lib/service-page/category-content';
import type { ServiceCategoryContentMap } from '@/lib/types/service-page';
import type { CategoryItem } from '@/services/category';
import type { ProductListItem } from '@/services/product';

export interface ManualItem {
  id: string;
  title: string;
  description: string;
  pdfUrl: string;
  imageUrl: string;
  size: string;
  updated: string;
}

export interface VideoItem {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  youtubeId: string;
}

export interface CategoryData {
  title: string;
  manuals: ManualItem[];
  videos: VideoItem[];
  images: string[];
}

type TitleLocale = 'en' | 'fr' | 'zh';

const clean = (value?: string) => (value ?? '').trim();

function resolveCategoryTitle(category: CategoryItem, locale: string): string {
  const byLocale: Record<TitleLocale, string> = {
    en: clean(category.nameEn),
    fr: clean(category.nameFr),
    zh: clean(category.nameZh),
  };
  const wanted = (['en', 'fr', 'zh'] as const).includes(locale as TitleLocale) ? (locale as TitleLocale) : 'en';
  return byLocale[wanted] || byLocale.en;
}

export function buildCategoryDataMap(
  categories: CategoryItem[],
  content: ServiceCategoryContentMap,
  productsByCategorySlug: Record<string, ProductListItem[]>,
  locale: string,
  fallbackImage: string,
): Record<string, CategoryData> {
  const result: Record<string, CategoryData> = {};

  for (const category of categories) {
    const images = (productsByCategorySlug[category.slug] ?? []).map((p) => p.image).filter(Boolean);
    const categoryContent = contentFor(content, category.id);

    const manuals = categoryContent.manuals.map((m, idx) => ({
      id: m.id,
      ...resolveManual(m, locale),
      pdfUrl: m.pdfUrl,
      imageUrl: images.length ? images[idx % images.length] : fallbackImage,
      size: m.size ?? '',
      updated: m.updated ?? '',
    }));

    const videos = categoryContent.videos.map((v) => ({
      id: v.id,
      ...resolveVideo(v, locale),
      thumbnail: v.thumbnail,
      youtubeId: v.youtubeId,
    }));

    result[category.slug] = {
      title: resolveCategoryTitle(category, locale),
      manuals,
      videos,
      images,
    };
  }

  return result;
}

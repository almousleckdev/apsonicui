import type {
  ServiceCategoryContent,
  ServiceCategoryContentMap,
  ServiceManualItem,
  ServiceVideoItem,
} from '@/lib/types/service-page';

type ContentLocale = 'en' | 'fr' | 'zh';

const clean = (value?: string) => (value ?? '').trim();

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now());
}

function pick(item: ServiceManualItem | ServiceVideoItem, field: 'title' | 'description', locale: string): string {
  const byLocale: Record<ContentLocale, string> = {
    en: clean(item[`${field}En`]),
    fr: clean(item[`${field}Fr`]),
    zh: clean(item[`${field}Zh`]),
  };
  const wanted = (['en', 'fr', 'zh'] as const).includes(locale as ContentLocale) ? (locale as ContentLocale) : 'en';
  return byLocale[wanted] || byLocale.en;
}

export function resolveManual(manual: ServiceManualItem, locale: string): { title: string; description: string } {
  return { title: pick(manual, 'title', locale), description: pick(manual, 'description', locale) };
}

export function resolveVideo(video: ServiceVideoItem, locale: string): { title: string; description: string } {
  return { title: pick(video, 'title', locale), description: pick(video, 'description', locale) };
}

export function createEmptyManual(): ServiceManualItem {
  return { id: newId(), titleEn: '', pdfUrl: '' };
}

export function createEmptyVideo(): ServiceVideoItem {
  return { id: newId(), titleEn: '', youtubeId: '', thumbnail: '' };
}

export function addManual(content: ServiceCategoryContent, manual: ServiceManualItem = createEmptyManual()): ServiceCategoryContent {
  return { ...content, manuals: [...content.manuals, manual] };
}

export function removeManual(content: ServiceCategoryContent, id: string): ServiceCategoryContent {
  return { ...content, manuals: content.manuals.filter((m) => m.id !== id) };
}

export function addVideo(content: ServiceCategoryContent, video: ServiceVideoItem = createEmptyVideo()): ServiceCategoryContent {
  return { ...content, videos: [...content.videos, video] };
}

export function removeVideo(content: ServiceCategoryContent, id: string): ServiceCategoryContent {
  return { ...content, videos: content.videos.filter((v) => v.id !== id) };
}

export function contentFor(map: ServiceCategoryContentMap, categoryId: number): ServiceCategoryContent {
  return map[String(categoryId)] ?? { manuals: [], videos: [] };
}

export function setContentFor(
  map: ServiceCategoryContentMap,
  categoryId: number,
  content: ServiceCategoryContent,
): ServiceCategoryContentMap {
  return { ...map, [String(categoryId)]: content };
}

export type ContentLang = 'en' | 'fr' | 'zh';
export const CONTENT_LANGS: readonly ContentLang[] = ['en', 'fr', 'zh'];

/** Each language written in itself, so the buttons read the same whatever the admin display mode is. */
export const LANGUAGE_NAMES: Record<ContentLang, string> = { en: 'English', fr: 'Français', zh: '中文' };

/** True for text with nothing a visitor would see: empty, spaces only, or HTML without text such as "<p></p>". */
export function isBlankText(value: unknown): boolean {
  if (typeof value !== 'string') return true;
  if (/<(img|video|iframe|hr)\b/i.test(value)) return false;
  return value.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').trim() === '';
}

type ProductTextLocale = 'en' | 'fr' | 'zh';

/** Text for the visitor's language, falling back to English when blank or missing. */
export function resolveProductText(byLocale: Partial<Record<ProductTextLocale, string | undefined>>, locale: string): string {
  const wanted = (['en', 'fr', 'zh'] as const).includes(locale as ProductTextLocale) ? (locale as ProductTextLocale) : 'en';
  return (byLocale[wanted] ?? '').trim() || (byLocale.en ?? '').trim();
}

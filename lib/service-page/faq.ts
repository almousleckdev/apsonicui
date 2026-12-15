import type { ServiceFaqItem } from '@/lib/types/service-page';

type FaqLocale = 'en' | 'fr' | 'zh';

const clean = (value?: string) => (value ?? '').trim();

/** Text for the visitor's language, falling back to English when blank or missing. */
function pick(item: ServiceFaqItem, field: 'question' | 'answer', locale: string): string {
  const byLocale: Record<FaqLocale, string> = {
    en: clean(item[`${field}En`]),
    fr: clean(item[`${field}Fr`]),
    zh: clean(item[`${field}Zh`]),
  };
  const wanted = (['en', 'fr', 'zh'] as const).includes(locale as FaqLocale) ? (locale as FaqLocale) : 'en';
  return byLocale[wanted] || byLocale.en;
}

export function resolveFaq(faq: ServiceFaqItem, locale: string): { question: string; answer: string } {
  return { question: pick(faq, 'question', locale), answer: pick(faq, 'answer', locale) };
}

export function createEmptyFaq(): ServiceFaqItem {
  const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now());
  return { id, questionEn: '', answerEn: '' };
}

export function addFaq(faqs: ServiceFaqItem[], faq: ServiceFaqItem = createEmptyFaq()): ServiceFaqItem[] {
  return [...faqs, faq];
}

export function removeFaq(faqs: ServiceFaqItem[], id: string): ServiceFaqItem[] {
  return faqs.filter((f) => f.id !== id);
}

export function moveFaq(faqs: ServiceFaqItem[], id: string, direction: 'up' | 'down'): ServiceFaqItem[] {
  const delta = direction === 'up' ? -1 : 1;
  const from = faqs.findIndex((f) => f.id === id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= faqs.length) return faqs;
  const next = [...faqs];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

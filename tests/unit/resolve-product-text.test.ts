import { describe, expect, it } from 'vitest';
import { resolveProductText } from '@/lib/products/resolve-product-text';

describe('resolveProductText', () => {
  it('returns the matching language when present', () => {
    expect(resolveProductText({ en: 'Hello', fr: 'Bonjour', zh: '你好' }, 'fr')).toBe('Bonjour');
  });

  it('falls back to English when the matching language is missing or blank', () => {
    expect(resolveProductText({ en: 'Hello', zh: '你好' }, 'fr')).toBe('Hello');
    expect(resolveProductText({ en: 'Hello', fr: '   ' }, 'fr')).toBe('Hello');
  });

  it('treats an unrecognized locale as English', () => {
    expect(resolveProductText({ en: 'Hello', fr: 'Bonjour' }, 'de')).toBe('Hello');
  });
});

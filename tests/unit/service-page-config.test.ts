import { describe, expect, it } from 'vitest';
import { DEFAULT_SERVICE_PAGE_CONFIG } from '@/lib/types/service-page';

describe('DEFAULT_SERVICE_PAGE_CONFIG', () => {
  it('has a hero, exactly two feature cards, at least one FAQ, and starts with no category content', () => {
    expect(DEFAULT_SERVICE_PAGE_CONFIG.hero.titleEn).toBeTruthy();
    expect(DEFAULT_SERVICE_PAGE_CONFIG.featureCards).toHaveLength(2);
    expect(DEFAULT_SERVICE_PAGE_CONFIG.faqs.length).toBeGreaterThan(0);
    expect(DEFAULT_SERVICE_PAGE_CONFIG.categoryContent).toEqual({});
  });
});

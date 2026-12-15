// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function stubFetch(configValue: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.includes('/cms/config/')) {
        return new Response(JSON.stringify({ success: true, data: { configValue: JSON.stringify(configValue) } }), { status: 200 });
      }
      return new Response(JSON.stringify({ message: 'not found' }), { status: 404 });
    }),
  );
}

async function loadService() {
  vi.resetModules();
  return import('@/services/service-page-service');
}

describe('servicePageService.getServicePageConfig — feature card migration', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('drops old-shape cards that have no categoryId', async () => {
    stubFetch({ featureCards: [{ id: 'old', titleEn: 'Two-Wheelers', image: '/x.png', href: '/services/locations' }] });
    const { servicePageService } = await loadService();
    const config = await servicePageService.getServicePageConfig();
    expect(config.featureCards).toEqual([]);
  });

  it('keeps cards that already have a numeric categoryId', async () => {
    const card = { id: 'new', categoryId: 7, descriptionEn: 'd', ctaTextEn: 'View' };
    stubFetch({ featureCards: [card] });
    const { servicePageService } = await loadService();
    const config = await servicePageService.getServicePageConfig();
    expect(config.featureCards).toEqual([card]);
  });
});

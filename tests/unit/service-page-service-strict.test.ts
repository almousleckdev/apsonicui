// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SERVICE_PAGE_CONFIG } from '@/lib/types/service-page';

const ok = (data: unknown) => new Response(JSON.stringify({ success: true, data }), { status: 200 });
const status = (code: number) => new Response(JSON.stringify({ message: 'nope' }), { status: code });

/**
 * Routes by endpoint: the hero/customSections/categoryContent/sectionOrder blob still lives at
 * /cms/config/ and can be "not saved yet" (404); the FAQ and feature-card lists are their own
 * backend resources at /admin/service-faqs and /admin/service-feature-cards and always return an
 * array (empty when nothing is saved yet) — they never 404.
 */
function stubFetch(blobHandler: () => Response | Promise<Response>) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.includes('/admin/service-faqs')) return ok([]);
      if (url.includes('/admin/service-feature-cards')) return ok([]);
      return blobHandler();
    }),
  );
}

async function loadService() {
  vi.resetModules();
  return import('@/services/service-page-service');
}

/**
 * Same rationale as the locations strict getter: the admin's edited hero must never be silently
 * replaced by the seed defaults just because a fetch failed while loading the editor.
 */
describe('servicePageService.getServicePageConfigStrict', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the seed defaults when nothing has been saved yet (404)', async () => {
    stubFetch(() => status(404));
    const { servicePageService } = await loadService();
    await expect(servicePageService.getServicePageConfigStrict()).resolves.toEqual({
      ...DEFAULT_SERVICE_PAGE_CONFIG,
      faqs: [],
      featureCards: [],
    });
  });

  it('rejects instead of silently returning defaults on a real server failure', async () => {
    stubFetch(() => status(500));
    const { servicePageService } = await loadService();
    await expect(servicePageService.getServicePageConfigStrict()).rejects.toThrow();
  });

  it('rejects when the FAQ list fails to load, even if the blob loads fine', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/admin/service-faqs')) return status(500);
        if (url.includes('/admin/service-feature-cards')) return ok([]);
        return ok({ configValue: '{}' });
      }),
    );
    const { servicePageService } = await loadService();
    await expect(servicePageService.getServicePageConfigStrict()).rejects.toThrow();
  });

  it('returns the saved hero merged with the saved FAQs and cards', async () => {
    const savedHero = { ...DEFAULT_SERVICE_PAGE_CONFIG.hero, titleEn: 'Custom Hero' };
    const faq = { id: '1', questionEn: 'Q', answerEn: 'A', displayOrder: 0 };
    const card = { id: '2', categoryId: 7, displayOrder: 0 };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/admin/service-faqs')) return ok([faq]);
        if (url.includes('/admin/service-feature-cards')) return ok([card]);
        return ok({ configValue: JSON.stringify({ hero: savedHero }) });
      }),
    );
    const { servicePageService } = await loadService();
    const config = await servicePageService.getServicePageConfigStrict();
    expect(config.hero).toEqual(savedHero);
    expect(config.faqs).toEqual([{ id: '1', questionEn: 'Q', answerEn: 'A' }]);
    expect(config.featureCards).toEqual([{ id: '2', categoryId: 7, descriptionEn: '', ctaTextEn: '' }]);
  });
});

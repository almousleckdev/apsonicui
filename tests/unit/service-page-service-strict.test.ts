// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SERVICE_PAGE_CONFIG } from '@/lib/types/service-page';

const ok = (data: unknown) => new Response(JSON.stringify({ success: true, data }), { status: 200 });
const status = (code: number) => new Response(JSON.stringify({ message: 'nope' }), { status: code });

function stubFetch(handler: (url: string) => Response | Promise<Response>) {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => handler(url)));
}

async function loadService() {
  vi.resetModules();
  return import('@/services/service-page-service');
}

/**
 * Same rationale as the locations strict getter: the admin's edited hero/FAQ/cards must never be
 * silently replaced by the seed defaults just because a fetch failed while loading the editor.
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
    await expect(servicePageService.getServicePageConfigStrict()).resolves.toEqual(DEFAULT_SERVICE_PAGE_CONFIG);
  });

  it('rejects instead of silently returning defaults on a real server failure', async () => {
    stubFetch(() => status(500));
    const { servicePageService } = await loadService();
    await expect(servicePageService.getServicePageConfigStrict()).rejects.toThrow();
  });

  it('returns the saved config on success', async () => {
    const saved = { ...DEFAULT_SERVICE_PAGE_CONFIG, hero: { ...DEFAULT_SERVICE_PAGE_CONFIG.hero, titleEn: 'Custom Hero' } };
    stubFetch(() => ok({ configValue: JSON.stringify(saved) }));
    const { servicePageService } = await loadService();
    await expect(servicePageService.getServicePageConfigStrict()).resolves.toEqual(saved);
  });
});

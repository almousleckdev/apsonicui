// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SERVICE_PAGE_CONFIG } from '@/lib/types/service-page';

function stubFetch() {
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      calls.push({ url, init });
      if (url.includes('/admin/cms/config/')) {
        return new Response(JSON.stringify({ success: true, data: { configValue: '{}' } }), { status: 200 });
      }
      if (url === '/api/revalidate') {
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }
      return new Response(JSON.stringify({ message: 'not found' }), { status: 404 });
    }),
  );
  return calls;
}

async function loadService() {
  vi.resetModules();
  return import('@/services/service-page-service');
}

/**
 * The public /services page caches this config for up to 120s (next: {revalidate}). Without
 * busting that cache right after a save, an admin's edit silently takes up to two minutes to
 * appear — exactly the "it saves but nothing changes on the page" report this pins down.
 */
describe('servicePageService.saveServicePageConfig', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('busts the public page cache immediately after saving', async () => {
    const calls = stubFetch();
    const { servicePageService } = await loadService();

    await servicePageService.saveServicePageConfig(DEFAULT_SERVICE_PAGE_CONFIG);

    const revalidateCall = calls.find((c) => c.url === '/api/revalidate');
    expect(revalidateCall).toBeDefined();
    expect(JSON.parse(revalidateCall!.init.body as string)).toEqual({ tags: ['service-page'] });
  });

  it('still resolves the save even if busting the cache fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/admin/cms/config/')) {
          return new Response(JSON.stringify({ success: true, data: { configValue: '{}' } }), { status: 200 });
        }
        throw new Error('network down');
      }),
    );
    const { servicePageService } = await loadService();
    await expect(servicePageService.saveServicePageConfig(DEFAULT_SERVICE_PAGE_CONFIG)).resolves.toBeTruthy();
  });
});

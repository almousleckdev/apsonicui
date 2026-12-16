// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SERVICE_LOCATIONS } from '@/lib/types/service-location';

function stubFetch() {
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      calls.push({ url, init });
      if (url.includes('/admin/cms/config/')) {
        return new Response(JSON.stringify({ success: true, data: { configValue: '[]' } }), { status: 200 });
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
  return import('@/services/service-location-service');
}

/**
 * Same cache-busting requirement as the service-page config: the public /services,
 * /services/locations, /services/parts pages and the homepage widget all cache this list for
 * up to 120s, so a save must bust that cache immediately or edits appear to do nothing.
 */
describe('serviceLocationService.saveServiceLocations', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('busts the public page cache immediately after saving', async () => {
    const calls = stubFetch();
    const { serviceLocationService } = await loadService();

    await serviceLocationService.saveServiceLocations(DEFAULT_SERVICE_LOCATIONS);

    const revalidateCall = calls.find((c) => c.url === '/api/revalidate');
    expect(revalidateCall).toBeDefined();
    expect(JSON.parse(revalidateCall!.init.body as string)).toEqual({ tags: ['service-locations'] });
  });

  it('still resolves the save even if busting the cache fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/admin/cms/config/')) {
          return new Response(JSON.stringify({ success: true, data: { configValue: '[]' } }), { status: 200 });
        }
        throw new Error('network down');
      }),
    );
    const { serviceLocationService } = await loadService();
    await expect(serviceLocationService.saveServiceLocations(DEFAULT_SERVICE_LOCATIONS)).resolves.toBeTruthy();
  });
});

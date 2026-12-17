// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ServiceLocation } from '@/lib/types/service-location';

const LOCATION: ServiceLocation = {
  id: 'new-1',
  name: 'Test Dealer',
  type: 'dealer',
  country: 'Ghana',
  address: '1 Main Street',
  active: true,
  displayOrder: 0,
};

function stubFetch() {
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      calls.push({ url, init });
      if (url.includes('/admin/service-locations')) {
        return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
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
 * Same cache-busting requirement as the service-page config: the public /services and homepage finder
 * cache this list for up to 120s, so any admin write — a batch save, a single immediate delete, or a
 * reset — must bust that cache right away or the edit appears to do nothing.
 */
describe('serviceLocationService cache busting', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('busts the public page cache after saving', async () => {
    const calls = stubFetch();
    const { serviceLocationService } = await loadService();

    await serviceLocationService.saveServiceLocations([LOCATION]);

    const revalidateCall = calls.find((c) => c.url === '/api/revalidate');
    expect(revalidateCall).toBeDefined();
    expect(JSON.parse(revalidateCall!.init.body as string)).toEqual({ tags: ['service-locations'] });
  });

  it('busts the public page cache after an immediate delete', async () => {
    const calls = stubFetch();
    const { serviceLocationService } = await loadService();

    await serviceLocationService.deleteServiceLocation('7');

    const revalidateCall = calls.find((c) => c.url === '/api/revalidate');
    expect(revalidateCall).toBeDefined();
  });

  it('still resolves the save even if busting the cache fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/admin/service-locations')) {
          return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
        }
        throw new Error('network down');
      }),
    );
    const { serviceLocationService } = await loadService();
    await expect(serviceLocationService.saveServiceLocations([LOCATION])).resolves.toBeTruthy();
  });

  it('sends no id for a location not yet saved, and the real id for an existing one', async () => {
    const calls = stubFetch();
    const { serviceLocationService } = await loadService();

    await serviceLocationService.saveServiceLocations([LOCATION, { ...LOCATION, id: '42', name: 'Existing' }]);

    const saveCall = calls.find((c) => c.url.endsWith('/admin/service-locations') && c.init.method === 'PUT');
    const body = JSON.parse(saveCall!.init.body as string);
    expect(body[0].id).toBeNull();
    expect(body[1].id).toBe('42');
  });
});

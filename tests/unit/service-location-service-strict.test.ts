// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SERVICE_LOCATIONS } from '@/lib/types/service-location';

const ok = (data: unknown) => new Response(JSON.stringify({ success: true, data }), { status: 200 });
const status = (code: number) => new Response(JSON.stringify({ message: 'nope' }), { status: code });

function stubFetch(handler: (url: string) => Response | Promise<Response>) {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => handler(url)));
}

async function loadService() {
  vi.resetModules();
  return import('@/services/service-location-service');
}

/**
 * The admin screen is now the only place real dealer/office data is entered, so it must be able to
 * tell "nothing saved yet" (404) apart from a real failure. Showing the seed defaults for a real
 * failure is fine for the public page's silent fallback, but on the admin screen a careless Save
 * right after would overwrite the admin's actual data with those defaults.
 */
describe('serviceLocationService.getServiceLocationsStrict', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the seed defaults when nothing has been saved yet (404)', async () => {
    stubFetch(() => status(404));
    const { serviceLocationService } = await loadService();
    await expect(serviceLocationService.getServiceLocationsStrict()).resolves.toEqual(DEFAULT_SERVICE_LOCATIONS);
  });

  it('rejects instead of silently returning defaults on a real server failure', async () => {
    stubFetch(() => status(500));
    const { serviceLocationService } = await loadService();
    await expect(serviceLocationService.getServiceLocationsStrict()).rejects.toThrow();
  });

  it('returns the saved list on success', async () => {
    const saved = [{ ...DEFAULT_SERVICE_LOCATIONS[0], name: 'Custom Dealer' }];
    stubFetch(() => ok({ configValue: JSON.stringify(saved) }));
    const { serviceLocationService } = await loadService();
    await expect(serviceLocationService.getServiceLocationsStrict()).resolves.toEqual(saved);
  });
});

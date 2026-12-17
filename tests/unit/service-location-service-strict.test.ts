// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ok = (data: unknown) => new Response(JSON.stringify({ success: true, data }), { status: 200 });
const status = (code: number) => new Response(JSON.stringify({ message: 'nope' }), { status: code });

function stubFetch(handler: (url: string) => Response | Promise<Response>) {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => handler(url)));
}

async function loadService() {
  vi.resetModules();
  return import('@/services/service-location-service');
}

const DTO = {
  id: '7',
  name: 'Custom Dealer',
  type: 'dealer',
  country: 'Ghana',
  city: 'Accra',
  address: '1 Main Street',
  active: true,
  showOnHomepage: true,
  displayOrder: 0,
};

/**
 * Locations are now their own backend-managed records (not a JSON blob), so the admin screen's strict
 * fetch is a real authenticated list call: any failure must propagate, there is no "not configured yet"
 * case to special-case anymore.
 */
describe('serviceLocationService.getServiceLocationsStrict', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('rejects on a server failure', async () => {
    stubFetch(() => status(500));
    const { serviceLocationService } = await loadService();
    await expect(serviceLocationService.getServiceLocationsStrict()).rejects.toThrow();
  });

  it('maps the saved list on success', async () => {
    stubFetch(() => ok([DTO]));
    const { serviceLocationService } = await loadService();
    await expect(serviceLocationService.getServiceLocationsStrict()).resolves.toEqual([
      {
        id: '7',
        name: 'Custom Dealer',
        type: 'dealer',
        country: 'Ghana',
        city: 'Accra',
        address: '1 Main Street',
        phone: undefined,
        email: undefined,
        mapEmbedUrl: undefined,
        lat: undefined,
        lng: undefined,
        workingHours: undefined,
        active: true,
        showOnHomepage: true,
        displayOrder: 0,
      },
    ]);
  });

  it('returns an empty list when nothing has been saved yet', async () => {
    stubFetch(() => ok([]));
    const { serviceLocationService } = await loadService();
    await expect(serviceLocationService.getServiceLocationsStrict()).resolves.toEqual([]);
  });
});

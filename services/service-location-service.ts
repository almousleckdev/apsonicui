import { ServiceLocation, DEFAULT_SERVICE_LOCATIONS } from '@/lib/types/service-location';
import { apiClient, ApiError } from './api-client';

const CONFIG_KEY = 'service_locations_config';
const CACHE_TAG = 'service-locations';

/** Backend SystemConfig payload: the service locations list is stored as a JSON string. */
interface StoredConfig {
  configValue?: string;
}

/**
 * Busts the public site's cached locations fetch right after an admin save, so a visitor
 * doesn't keep seeing the pre-edit list for up to the fetch's own 120s revalidate window.
 * Best-effort: a failure here must never fail the save itself.
 */
async function revalidateServiceLocations(): Promise<void> {
  try {
    await fetch('/api/revalidate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-revalidate-secret': process.env.NEXT_PUBLIC_REVALIDATE_SECRET || 'dev-revalidate-secret',
      },
      body: JSON.stringify({ tags: [CACHE_TAG] }),
    });
  } catch {
    // Best-effort — the page still updates on its own once the normal revalidate window elapses.
  }
}

export const serviceLocationService = {
  async getServiceLocations(): Promise<ServiceLocation[]> {
    try {
      const response = await apiClient<StoredConfig>(`/cms/config/${CONFIG_KEY}`, {
        method: 'GET',
        requiresAuth: false,
        silent: true, // Don't toast if it doesn't exist yet
        next: { revalidate: 120, tags: [CACHE_TAG] },
      });

      if (response.data && response.data.configValue) {
        const stored = JSON.parse(response.data.configValue);
        if (Array.isArray(stored)) return stored;
      }
    } catch {
      // Not saved yet (404) or unreachable: fall back to the defaults.
    }
    return DEFAULT_SERVICE_LOCATIONS;
  },

  /**
   * For the admin screen only: a real fetch failure must never surface as the seed defaults,
   * since a careless Save right after loading would then overwrite real admin-entered data with
   * them. Only a 404 ("nothing saved yet") is treated as the defaults; anything else rejects.
   */
  async getServiceLocationsStrict(): Promise<ServiceLocation[]> {
    try {
      const response = await apiClient<StoredConfig>(`/cms/config/${CONFIG_KEY}`, {
        method: 'GET',
        requiresAuth: false,
        silent: true,
      });

      if (response.data && response.data.configValue) {
        const stored = JSON.parse(response.data.configValue);
        if (Array.isArray(stored)) return stored;
      }
      return DEFAULT_SERVICE_LOCATIONS;
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        return DEFAULT_SERVICE_LOCATIONS;
      }
      throw e;
    }
  },

  async saveServiceLocations(locations: ServiceLocation[]): Promise<ServiceLocation[]> {
    try {
      await apiClient<StoredConfig>(`/admin/cms/config/${CONFIG_KEY}`, {
        method: 'PUT',
        requiresAuth: true,
        body: JSON.stringify({ configValue: JSON.stringify(locations) }),
      });

      await revalidateServiceLocations();

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('service-locations-updated'));
      }
      return locations;
    } catch (e) {
      console.error('Failed to save service locations:', e);
      throw e;
    }
  },

  async resetToDefault(): Promise<ServiceLocation[]> {
    return this.saveServiceLocations(DEFAULT_SERVICE_LOCATIONS);
  },
};

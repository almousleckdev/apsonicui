import { ServiceLocation, DEFAULT_SERVICE_LOCATIONS } from '@/lib/types/service-location';
import { apiClient } from './api-client';

const CONFIG_KEY = 'service_locations_config';

/** Backend SystemConfig payload: the service locations list is stored as a JSON string. */
interface StoredConfig {
  configValue?: string;
}

export const serviceLocationService = {
  async getServiceLocations(): Promise<ServiceLocation[]> {
    try {
      const response = await apiClient<StoredConfig>(`/cms/config/${CONFIG_KEY}`, {
        method: 'GET',
        requiresAuth: false,
        silent: true, // Don't toast if it doesn't exist yet
        next: { revalidate: 120 },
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

  async saveServiceLocations(locations: ServiceLocation[]): Promise<ServiceLocation[]> {
    try {
      await apiClient<StoredConfig>(`/admin/cms/config/${CONFIG_KEY}`, {
        method: 'PUT',
        requiresAuth: true,
        body: JSON.stringify({ configValue: JSON.stringify(locations) }),
      });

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

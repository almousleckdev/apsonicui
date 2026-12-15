import { ServicePageConfig, DEFAULT_SERVICE_PAGE_CONFIG } from '@/lib/types/service-page';
import { apiClient, ApiError } from './api-client';

const CONFIG_KEY = 'service_page_config';

/** Backend SystemConfig payload: the service page config is stored as a JSON string. */
interface StoredConfig {
  configValue?: string;
}

export const servicePageService = {
  async getServicePageConfig(): Promise<ServicePageConfig> {
    try {
      const response = await apiClient<StoredConfig>(`/cms/config/${CONFIG_KEY}`, {
        method: 'GET',
        requiresAuth: false,
        silent: true, // Don't toast if it doesn't exist yet
        next: { revalidate: 120 },
      });

      if (response.data && response.data.configValue) {
        const stored = JSON.parse(response.data.configValue);
        return {
          ...DEFAULT_SERVICE_PAGE_CONFIG,
          ...stored,
          hero: { ...DEFAULT_SERVICE_PAGE_CONFIG.hero, ...(stored.hero || {}) },
        };
      }
    } catch {
      // Not saved yet (404) or unreachable: fall back to the defaults.
    }
    return DEFAULT_SERVICE_PAGE_CONFIG;
  },

  /**
   * For the admin screen only: a real fetch failure must never surface as the seed defaults,
   * since a careless Save right after loading would then overwrite the admin's real hero/FAQ/cards
   * with them. Only a 404 ("nothing saved yet") is treated as the defaults; anything else rejects.
   */
  async getServicePageConfigStrict(): Promise<ServicePageConfig> {
    try {
      const response = await apiClient<StoredConfig>(`/cms/config/${CONFIG_KEY}`, {
        method: 'GET',
        requiresAuth: false,
        silent: true,
      });

      if (response.data && response.data.configValue) {
        const stored = JSON.parse(response.data.configValue);
        return {
          ...DEFAULT_SERVICE_PAGE_CONFIG,
          ...stored,
          hero: { ...DEFAULT_SERVICE_PAGE_CONFIG.hero, ...(stored.hero || {}) },
        };
      }
      return DEFAULT_SERVICE_PAGE_CONFIG;
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        return DEFAULT_SERVICE_PAGE_CONFIG;
      }
      throw e;
    }
  },

  async saveServicePageConfig(config: ServicePageConfig): Promise<ServicePageConfig> {
    try {
      await apiClient<StoredConfig>(`/admin/cms/config/${CONFIG_KEY}`, {
        method: 'PUT',
        requiresAuth: true,
        body: JSON.stringify({ configValue: JSON.stringify(config) }),
      });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('service-page-config-updated'));
      }
      return config;
    } catch (e) {
      console.error('Failed to save service page config:', e);
      throw e;
    }
  },

  async resetToDefault(): Promise<ServicePageConfig> {
    return this.saveServicePageConfig(DEFAULT_SERVICE_PAGE_CONFIG);
  },
};

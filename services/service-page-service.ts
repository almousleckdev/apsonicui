import { ServicePageConfig, DEFAULT_SERVICE_PAGE_CONFIG } from '@/lib/types/service-page';
import { apiClient, ApiError } from './api-client';

const CONFIG_KEY = 'service_page_config';
const CACHE_TAG = 'service-page';

/** Backend SystemConfig payload: the service page config is stored as a JSON string. */
interface StoredConfig {
  configValue?: string;
}

/**
 * Busts the public site's cached service-page fetch right after an admin save, so a visitor
 * doesn't keep seeing the pre-edit content for up to the fetch's own 120s revalidate window.
 * Best-effort: a failure here must never fail the save itself.
 */
async function revalidateServicePage(): Promise<void> {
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

/**
 * Drops any feature card saved before cards referenced a category (no numeric categoryId) — those
 * old entries have no title/image fields to render anymore and would otherwise show up blank.
 */
function dropInvalidCards(config: ServicePageConfig): ServicePageConfig {
  return { ...config, featureCards: config.featureCards.filter((c) => typeof c.categoryId === 'number') };
}

export const servicePageService = {
  async getServicePageConfig(): Promise<ServicePageConfig> {
    try {
      const response = await apiClient<StoredConfig>(`/cms/config/${CONFIG_KEY}`, {
        method: 'GET',
        requiresAuth: false,
        silent: true, // Don't toast if it doesn't exist yet
        next: { revalidate: 120, tags: [CACHE_TAG] },
      });

      if (response.data && response.data.configValue) {
        const stored = JSON.parse(response.data.configValue);
        return dropInvalidCards({
          ...DEFAULT_SERVICE_PAGE_CONFIG,
          ...stored,
          hero: { ...DEFAULT_SERVICE_PAGE_CONFIG.hero, ...(stored.hero || {}) },
        });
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
        return dropInvalidCards({
          ...DEFAULT_SERVICE_PAGE_CONFIG,
          ...stored,
          hero: { ...DEFAULT_SERVICE_PAGE_CONFIG.hero, ...(stored.hero || {}) },
        });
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

      await revalidateServicePage();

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

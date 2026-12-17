import { HomePageConfig, DEFAULT_HOMEPAGE_CONFIG } from '@/lib/types/homepage';
import { resolveHomeSectionOrder } from '@/lib/homepage/section-order';
import { apiClient } from './api-client';

const CONFIG_KEY = 'homepage_config';
const CACHE_TAG = 'homepage';

/** Backend SystemConfig payload: the homepage config is stored as a JSON string. */
interface StoredConfig {
  configValue?: string;
}

/**
 * Busts the public site's cached homepage fetch right after an admin save, so a visitor (or the
 * admin checking their own edit) doesn't keep seeing the pre-edit content for up to the fetch's
 * own 120s revalidate window. Best-effort: a failure here must never fail the save itself.
 */
async function revalidateHomepage(): Promise<void> {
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

export const homepageService = {
  async getHomepageConfig(): Promise<HomePageConfig> {
    try {
      const response = await apiClient<StoredConfig>(`/cms/config/${CONFIG_KEY}`, {
        method: 'GET',
        requiresAuth: false,
        silent: true, // Don't toast if it doesn't exist yet
        next: { revalidate: 120, tags: [CACHE_TAG] },
      });
      
      if (response.data && response.data.configValue) {
        const stored = JSON.parse(response.data.configValue);
        const customSections = stored.customSections ?? DEFAULT_HOMEPAGE_CONFIG.customSections;
        return {
          ...DEFAULT_HOMEPAGE_CONFIG,
          ...stored,
          hero: { ...DEFAULT_HOMEPAGE_CONFIG.hero, ...(stored.hero || {}) },
          visibility: { ...DEFAULT_HOMEPAGE_CONFIG.visibility, ...(stored.visibility || {}) },
          customSections,
          sectionOrder: resolveHomeSectionOrder(stored.sectionOrder, customSections),
        };
      }
    } catch {
      // Not saved yet (404) or unreachable: fall back to the defaults.
    }
    return DEFAULT_HOMEPAGE_CONFIG;
  },

  async saveHomepageConfig(config: HomePageConfig): Promise<HomePageConfig> {
    try {
      await apiClient<StoredConfig>(`/admin/cms/config/${CONFIG_KEY}`, {
        method: 'PUT',
        requiresAuth: true,
        body: JSON.stringify({ configValue: JSON.stringify(config) }),
      });

      await revalidateHomepage();

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('homepage-config-updated'));
      }
      return config;
    } catch (e) {
      console.error('Failed to save homepage config:', e);
      throw e;
    }
  },

  async resetToDefault(): Promise<HomePageConfig> {
    return this.saveHomepageConfig(DEFAULT_HOMEPAGE_CONFIG);
  },
};

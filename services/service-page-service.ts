import { ServicePageConfig, DEFAULT_SERVICE_PAGE_CONFIG } from '@/lib/types/service-page';
import { resolveServiceSectionOrder } from '@/lib/service-page/section-order';
import { serviceFaqService } from './service-faq-service';
import { serviceFeatureCardService } from './service-feature-card-service';
import { apiClient, ApiError } from './api-client';

const CONFIG_KEY = 'service_page_config';
const CACHE_TAG = 'service-page';

/**
 * Backend SystemConfig payload: hero/customSections/categoryContent/sectionOrder are still stored as
 * one JSON blob here. featureCards and faqs used to live in this same blob too, but each is now its
 * own soft-deletable backend resource (see service-faq-service.ts / service-feature-card-service.ts),
 * so an individual FAQ or card can go to Trash; getServicePageConfig merges all three back into one
 * ServicePageConfig for callers, and saveServicePageConfig no longer writes those two fields here.
 */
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

/** Reconciles a loaded config's section order against its current custom sections (see resolveServiceSectionOrder). */
function withSectionOrder(config: ServicePageConfig): ServicePageConfig {
  return { ...config, sectionOrder: resolveServiceSectionOrder(config.sectionOrder, config.customSections) };
}

async function fetchBlob(strict: boolean): Promise<Omit<ServicePageConfig, 'featureCards' | 'faqs'>> {
  try {
    const response = await apiClient<StoredConfig>(`/cms/config/${CONFIG_KEY}`, {
      method: 'GET',
      requiresAuth: false,
      silent: true, // Don't toast if it doesn't exist yet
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
    if (strict && !(e instanceof ApiError && e.status === 404)) {
      throw e;
    }
    // Not saved yet (404), or non-strict and unreachable: fall back to the defaults.
    return DEFAULT_SERVICE_PAGE_CONFIG;
  }
}

async function loadConfig(strict: boolean): Promise<ServicePageConfig> {
  const [blob, faqs, featureCards] = await Promise.all([
    fetchBlob(strict),
    strict ? serviceFaqService.getFaqsStrict() : serviceFaqService.getFaqs().catch(() => []),
    strict ? serviceFeatureCardService.getCardsStrict() : serviceFeatureCardService.getCards().catch(() => []),
  ]);
  return withSectionOrder({ ...blob, faqs, featureCards });
}

export const servicePageService = {
  async getServicePageConfig(): Promise<ServicePageConfig> {
    return loadConfig(false);
  },

  /**
   * For the admin screen only: a real fetch failure must never surface as the seed defaults,
   * since a careless Save right after loading would then overwrite the admin's real hero/FAQ/cards
   * with them. Only "nothing saved yet" is treated as the defaults; anything else rejects.
   */
  async getServicePageConfigStrict(): Promise<ServicePageConfig> {
    return loadConfig(true);
  },

  /** Saves only the hero/customSections/categoryContent/sectionOrder blob — featureCards and faqs are
   *  saved separately (see service-faq-service.ts / service-feature-card-service.ts). */
  async saveServicePageConfig(config: ServicePageConfig): Promise<ServicePageConfig> {
    try {
      const blob = { hero: config.hero, categoryContent: config.categoryContent, customSections: config.customSections, sectionOrder: config.sectionOrder };
      await apiClient<StoredConfig>(`/admin/cms/config/${CONFIG_KEY}`, {
        method: 'PUT',
        requiresAuth: true,
        body: JSON.stringify({ configValue: JSON.stringify(blob) }),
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

  /** Resets only the hero/customSections/categoryContent/sectionOrder blob to defaults. */
  async resetToDefault(): Promise<ServicePageConfig> {
    return this.saveServicePageConfig(DEFAULT_SERVICE_PAGE_CONFIG);
  },
};

import { ServiceFeatureCard } from '@/lib/types/service-page';
import { apiClient } from './api-client';

/** Same tag the Service page's hero/customSections blob fetch uses, so one revalidate call busts the whole page. */
const CACHE_TAG = 'service-page';

/** A client-only placeholder id (see createEmptyCard) — never sent to the backend as an id to update. */
export const isPersistedCardId = (id: string) => /^\d+$/.test(id);

interface ServiceFeatureCardDto {
  id: string;
  categoryId: number;
  descriptionEn?: string;
  descriptionFr?: string;
  descriptionZh?: string;
  ctaTextEn?: string;
  ctaTextFr?: string;
  ctaTextZh?: string;
  displayOrder: number;
}

function fromDto(dto: ServiceFeatureCardDto): ServiceFeatureCard {
  return {
    id: dto.id,
    categoryId: dto.categoryId,
    descriptionEn: dto.descriptionEn ?? '',
    descriptionFr: dto.descriptionFr,
    descriptionZh: dto.descriptionZh,
    ctaTextEn: dto.ctaTextEn ?? '',
    ctaTextFr: dto.ctaTextFr,
    ctaTextZh: dto.ctaTextZh,
  };
}

function toUpsertPayload(card: ServiceFeatureCard) {
  return {
    id: isPersistedCardId(card.id) ? card.id : null,
    categoryId: card.categoryId,
    descriptionEn: card.descriptionEn,
    descriptionFr: card.descriptionFr,
    descriptionZh: card.descriptionZh,
    ctaTextEn: card.ctaTextEn,
    ctaTextFr: card.ctaTextFr,
    ctaTextZh: card.ctaTextZh,
  };
}

/**
 * Busts the public site's cached service-page fetch right after an admin change, so a visitor
 * doesn't keep seeing the pre-edit content for up to the fetch's own revalidate window.
 * Best-effort: a failure here must never fail the write itself.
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

export const serviceFeatureCardService = {
  async getCards(): Promise<ServiceFeatureCard[]> {
    const response = await apiClient<ServiceFeatureCardDto[]>('/service-feature-cards', {
      method: 'GET',
      requiresAuth: false,
      silent: true,
      next: { revalidate: 120, tags: [CACHE_TAG] },
    });
    return (response.data ?? []).map(fromDto);
  },

  async getCardsStrict(): Promise<ServiceFeatureCard[]> {
    const response = await apiClient<ServiceFeatureCardDto[]>('/admin/service-feature-cards', {
      method: 'GET',
      requiresAuth: true,
    });
    return (response.data ?? []).map(fromDto);
  },

  /** Saves the full current list in one call: creates new rows, updates existing ones, and reorders. */
  async saveCards(cards: ServiceFeatureCard[]): Promise<ServiceFeatureCard[]> {
    const response = await apiClient<ServiceFeatureCardDto[]>('/admin/service-feature-cards', {
      method: 'PUT',
      requiresAuth: true,
      body: JSON.stringify(cards.map(toUpsertPayload)),
    });
    await revalidateServicePage();
    return (response.data ?? []).map(fromDto);
  },

  /** Deletes one card immediately (soft delete, recoverable from Trash) — no separate Save needed. */
  async deleteCard(id: string): Promise<void> {
    await apiClient<void>(`/admin/service-feature-cards/${id}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
    await revalidateServicePage();
  },

  async resetToDefault(): Promise<ServiceFeatureCard[]> {
    const response = await apiClient<ServiceFeatureCardDto[]>('/admin/service-feature-cards/reset', {
      method: 'POST',
      requiresAuth: true,
    });
    await revalidateServicePage();
    return (response.data ?? []).map(fromDto);
  },
};

import { ServiceFaqItem } from '@/lib/types/service-page';
import { apiClient } from './api-client';

/** Same tag the Service page's hero/customSections blob fetch uses, so one revalidate call busts the whole page. */
const CACHE_TAG = 'service-page';

/** A client-only placeholder id (see createEmptyFaq) — never sent to the backend as an id to update. */
export const isPersistedFaqId = (id: string) => /^\d+$/.test(id);

interface ServiceFaqDto {
  id: string;
  questionEn: string;
  questionFr?: string;
  questionZh?: string;
  answerEn: string;
  answerFr?: string;
  answerZh?: string;
  displayOrder: number;
}

function fromDto(dto: ServiceFaqDto): ServiceFaqItem {
  return {
    id: dto.id,
    questionEn: dto.questionEn,
    questionFr: dto.questionFr,
    questionZh: dto.questionZh,
    answerEn: dto.answerEn,
    answerFr: dto.answerFr,
    answerZh: dto.answerZh,
  };
}

function toUpsertPayload(faq: ServiceFaqItem) {
  return {
    id: isPersistedFaqId(faq.id) ? faq.id : null,
    questionEn: faq.questionEn,
    questionFr: faq.questionFr,
    questionZh: faq.questionZh,
    answerEn: faq.answerEn,
    answerFr: faq.answerFr,
    answerZh: faq.answerZh,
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

export const serviceFaqService = {
  async getFaqs(): Promise<ServiceFaqItem[]> {
    const response = await apiClient<ServiceFaqDto[]>('/service-faqs', {
      method: 'GET',
      requiresAuth: false,
      silent: true,
      next: { revalidate: 120, tags: [CACHE_TAG] },
    });
    return (response.data ?? []).map(fromDto);
  },

  async getFaqsStrict(): Promise<ServiceFaqItem[]> {
    const response = await apiClient<ServiceFaqDto[]>('/admin/service-faqs', {
      method: 'GET',
      requiresAuth: true,
    });
    return (response.data ?? []).map(fromDto);
  },

  /** Saves the full current list in one call: creates new rows, updates existing ones, and reorders. */
  async saveFaqs(faqs: ServiceFaqItem[]): Promise<ServiceFaqItem[]> {
    const response = await apiClient<ServiceFaqDto[]>('/admin/service-faqs', {
      method: 'PUT',
      requiresAuth: true,
      body: JSON.stringify(faqs.map(toUpsertPayload)),
    });
    await revalidateServicePage();
    return (response.data ?? []).map(fromDto);
  },

  /** Deletes one FAQ immediately (soft delete, recoverable from Trash) — no separate Save needed. */
  async deleteFaq(id: string): Promise<void> {
    await apiClient<void>(`/admin/service-faqs/${id}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
    await revalidateServicePage();
  },

  async resetToDefault(): Promise<ServiceFaqItem[]> {
    const response = await apiClient<ServiceFaqDto[]>('/admin/service-faqs/reset', {
      method: 'POST',
      requiresAuth: true,
    });
    await revalidateServicePage();
    return (response.data ?? []).map(fromDto);
  },
};

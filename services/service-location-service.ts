import { ServiceLocation } from '@/lib/types/service-location';
import { apiClient } from './api-client';

const CACHE_TAG = 'service-locations';

/** A client-only placeholder id (see createEmptyLocation) — never sent to the backend as an id to update. */
export const isPersistedId = (id: string) => /^\d+$/.test(id);

interface ServiceLocationDto {
  id: string;
  name: string;
  type: string;
  country?: string;
  city?: string;
  address?: string;
  phone?: string;
  email?: string;
  workingHours?: string;
  mapEmbedUrl?: string;
  lat?: number;
  lng?: number;
  active: boolean;
  showOnHomepage?: boolean;
  displayOrder: number;
}

function fromDto(dto: ServiceLocationDto): ServiceLocation {
  return {
    id: dto.id,
    name: dto.name,
    type: (dto.type as ServiceLocation['type']) ?? 'dealer',
    country: dto.country ?? '',
    city: dto.city,
    address: dto.address ?? '',
    phone: dto.phone,
    email: dto.email,
    mapEmbedUrl: dto.mapEmbedUrl,
    lat: dto.lat ?? undefined,
    lng: dto.lng ?? undefined,
    workingHours: dto.workingHours,
    active: dto.active,
    showOnHomepage: dto.showOnHomepage ?? undefined,
    displayOrder: dto.displayOrder,
  };
}

function toUpsertPayload(location: ServiceLocation) {
  return {
    id: isPersistedId(location.id) ? location.id : null,
    name: location.name,
    type: location.type,
    country: location.country,
    city: location.city,
    address: location.address,
    phone: location.phone,
    email: location.email,
    workingHours: location.workingHours,
    mapEmbedUrl: location.mapEmbedUrl,
    lat: location.lat,
    lng: location.lng,
    active: location.active,
    showOnHomepage: location.showOnHomepage,
  };
}

/**
 * Busts the public site's cached locations fetch right after an admin change, so a visitor
 * doesn't keep seeing the pre-edit list for up to the fetch's own revalidate window.
 * Best-effort: a failure here must never fail the write itself.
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

function notifyUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('service-locations-updated'));
  }
}

export const serviceLocationService = {
  /** Public: active locations only, for the homepage finder and the services page's branch offices. */
  async getServiceLocations(): Promise<ServiceLocation[]> {
    const response = await apiClient<ServiceLocationDto[]>('/service-locations', {
      method: 'GET',
      requiresAuth: false,
      silent: true,
      next: { revalidate: 120, tags: [CACHE_TAG] },
    });
    return (response.data ?? []).map(fromDto);
  },

  /** Admin: every non-deleted location (active and inactive), for the editor list. */
  async getServiceLocationsStrict(): Promise<ServiceLocation[]> {
    const response = await apiClient<ServiceLocationDto[]>('/admin/service-locations', {
      method: 'GET',
      requiresAuth: true,
    });
    return (response.data ?? []).map(fromDto);
  },

  /** Saves the full current list in one call: creates new rows, updates existing ones, and reorders. */
  async saveServiceLocations(locations: ServiceLocation[]): Promise<ServiceLocation[]> {
    const response = await apiClient<ServiceLocationDto[]>('/admin/service-locations', {
      method: 'PUT',
      requiresAuth: true,
      body: JSON.stringify(locations.map(toUpsertPayload)),
    });
    await revalidateServiceLocations();
    notifyUpdated();
    return (response.data ?? []).map(fromDto);
  },

  /** Deletes one location immediately (soft delete, recoverable from Trash) — no separate Save needed. */
  async deleteServiceLocation(id: string): Promise<void> {
    await apiClient<void>(`/admin/service-locations/${id}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
    await revalidateServiceLocations();
    notifyUpdated();
  },

  async resetToDefault(): Promise<ServiceLocation[]> {
    const response = await apiClient<ServiceLocationDto[]>('/admin/service-locations/reset', {
      method: 'POST',
      requiresAuth: true,
    });
    await revalidateServiceLocations();
    notifyUpdated();
    return (response.data ?? []).map(fromDto);
  },
};

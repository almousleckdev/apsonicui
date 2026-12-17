import type { ServiceLocation } from '@/lib/types/service-location';
import type { Store } from '@/lib/types/store';

/**
 * A client-only placeholder id for a location not yet saved — deliberately non-numeric (prefixed), since
 * the backend's real ids are plain numeric strings; the save mapping relies on that to tell "new" rows
 * (sent with no id, so the backend creates one) apart from existing ones (sent with their id, to update).
 */
function newId(): string {
  const unique = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now());
  return `new-${unique}`;
}

export function createEmptyLocation(): ServiceLocation {
  return { id: newId(), name: '', type: 'dealer', country: '', address: '', active: true, displayOrder: 0 };
}

export function addLocation(locations: ServiceLocation[], location: ServiceLocation = createEmptyLocation()): ServiceLocation[] {
  return [...locations, location];
}

export function removeLocation(locations: ServiceLocation[], id: string): ServiceLocation[] {
  return locations.filter((l) => l.id !== id);
}

export function moveLocation(locations: ServiceLocation[], id: string, direction: 'up' | 'down'): ServiceLocation[] {
  const delta = direction === 'up' ? -1 : 1;
  const from = locations.findIndex((l) => l.id === id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= locations.length) return locations;
  const next = [...locations];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** An explicit flag always wins; otherwise dealer/service default to shown and office defaults to hidden. */
export function resolvedShowOnHomepage(location: Pick<ServiceLocation, 'type' | 'showOnHomepage'>): boolean {
  if (location.showOnHomepage !== undefined) return location.showOnHomepage;
  return location.type !== 'office';
}

export function hasCoordinates(location: ServiceLocation): location is ServiceLocation & { lat: number; lng: number } {
  return typeof location.lat === 'number' && typeof location.lng === 'number';
}

export function locationsForHomepage(locations: ServiceLocation[]): (ServiceLocation & { lat: number; lng: number })[] {
  return locations.filter((l): l is ServiceLocation & { lat: number; lng: number } => l.active && resolvedShowOnHomepage(l) && hasCoordinates(l));
}

export function toStore(location: ServiceLocation & { lat: number; lng: number }): Store {
  return {
    id: location.id,
    name: location.name,
    address: location.address,
    type: location.type === 'dealer' ? 'dealer' : 'service',
    coordinates: { lat: location.lat, lng: location.lng },
    country: location.country,
    city: location.city,
    phone: location.phone,
    email: location.email,
    workingHours: location.workingHours,
  };
}

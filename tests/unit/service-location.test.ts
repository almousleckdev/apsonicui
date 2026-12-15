import { describe, expect, it } from 'vitest';
import { hasCoordinates, locationsForHomepage, resolvedShowOnHomepage, toStore } from '@/lib/service-location/location';
import type { ServiceLocation } from '@/lib/types/service-location';

const base: ServiceLocation = {
  id: '1', name: 'Accra Dealer', type: 'dealer', country: 'Ghana', address: 'Spintex Rd',
  active: true, displayOrder: 0,
};

describe('resolvedShowOnHomepage', () => {
  it('defaults dealer/service to shown and office to hidden when unset', () => {
    expect(resolvedShowOnHomepage({ type: 'dealer', showOnHomepage: undefined })).toBe(true);
    expect(resolvedShowOnHomepage({ type: 'service', showOnHomepage: undefined })).toBe(true);
    expect(resolvedShowOnHomepage({ type: 'office', showOnHomepage: undefined })).toBe(false);
  });
  it('an explicit value always wins over the type default', () => {
    expect(resolvedShowOnHomepage({ type: 'dealer', showOnHomepage: false })).toBe(false);
    expect(resolvedShowOnHomepage({ type: 'office', showOnHomepage: true })).toBe(true);
  });
});

describe('locationsForHomepage', () => {
  it('excludes locations with no coordinates even when flagged for the homepage', () => {
    const noCoords = { ...base, showOnHomepage: true };
    const withCoords = { ...base, id: '2', lat: 5.6, lng: -0.2, showOnHomepage: true };
    expect(locationsForHomepage([noCoords, withCoords]).map((l) => l.id)).toEqual(['2']);
  });
  it('excludes inactive and homepage-hidden locations', () => {
    const inactive = { ...base, id: '3', lat: 1, lng: 1, active: false, showOnHomepage: true };
    const hidden = { ...base, id: '4', lat: 1, lng: 1, showOnHomepage: false };
    expect(locationsForHomepage([inactive, hidden])).toEqual([]);
  });
});

describe('hasCoordinates / toStore', () => {
  it('maps a located ServiceLocation into the Store shape the map/list widgets expect', () => {
    const withCoords = { ...base, lat: 5.6, lng: -0.2 };
    expect(hasCoordinates(withCoords)).toBe(true);
    expect(toStore(withCoords)).toMatchObject({ id: '1', name: 'Accra Dealer', type: 'dealer', coordinates: { lat: 5.6, lng: -0.2 } });
  });
});

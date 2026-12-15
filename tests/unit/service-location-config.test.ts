import { describe, expect, it } from 'vitest';
import { DEFAULT_SERVICE_LOCATIONS } from '@/lib/types/service-location';

describe('DEFAULT_SERVICE_LOCATIONS', () => {
  it("merges today's offices and stores with no duplicate ids and every entry addressed", () => {
    const ids = DEFAULT_SERVICE_LOCATIONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(DEFAULT_SERVICE_LOCATIONS.length).toBeGreaterThanOrEqual(8);
    for (const loc of DEFAULT_SERVICE_LOCATIONS) {
      expect(loc.name).toBeTruthy();
      expect(loc.address).toBeTruthy();
    }
  });
});

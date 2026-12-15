import type { Store, StoreFilter } from '@/lib/types/store';
import { applyFilters } from '@/lib/utils/filtering';

// Filter stores based on criteria
export const filterStores = (stores: Store[], filter: StoreFilter): Store[] => {
  return applyFilters(stores, {
    exact: {
      type: filter.type,
    },
    partial: {
      country: filter.country,
    },
    search: filter.search ? {
      query: filter.search,
      fields: ['name', 'address', 'city', 'country'],
    } : undefined,
  });
};

// Get unique countries from stores
export const getCountries = (stores: Store[]): string[] => {
  const countries = new Set(stores.map((store) => store.country));
  return Array.from(countries).sort();
};


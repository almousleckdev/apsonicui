export type ServiceLocationType = 'office' | 'dealer' | 'service';

export interface ServiceLocation {
  id: string;
  name: string;
  type: ServiceLocationType;
  country: string;
  city?: string;
  address: string;
  phone?: string;
  email?: string;
  mapEmbedUrl?: string;
  lat?: number;
  lng?: number;
  workingHours?: string;
  active: boolean;
  /** undefined means "use the type default" — see lib/service-location/location.ts's resolvedShowOnHomepage. */
  showOnHomepage?: boolean;
  displayOrder: number;
}

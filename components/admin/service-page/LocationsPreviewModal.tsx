'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { T } from '@/components/admin/T';
import { PreviewModal } from '@/components/admin/shared/PreviewModal';
import { fixedServiceRenderers } from '@/components/service-page/fixed-sections';
import type { ServiceLocation } from '@/lib/types/service-location';

interface LocationsPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** The in-progress (not yet saved) locations list — previewed exactly as a visitor would see it if saved now. */
  locations: ServiceLocation[];
}

/**
 * Locations feed the "Branch Offices" block on /services — the same block the admin's Service Page
 * Preview renders — so this reuses that exact renderer rather than drawing its own grid.
 */
export const LocationsPreviewModal: React.FC<LocationsPreviewModalProps> = ({ isOpen, onClose, locations }) => {
  const t = useTranslations('services');
  const offices = locations.filter((l) => l.active);
  const renderers = fixedServiceRenderers({
    hero: { title: '', subtitle: '', highlight: '', backgroundImage: '' },
    cards: [],
    offices,
    faqs: [],
    locale: 'en',
    t,
  });

  return (
    <PreviewModal isOpen={isOpen} onClose={onClose} title={<T id="serviceLocations.previewTitle" />}>
      {renderers.branchOffices()}
    </PreviewModal>
  );
};

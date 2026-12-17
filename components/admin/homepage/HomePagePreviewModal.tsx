'use client';

import React, { useEffect, useState } from 'react';
import { T } from '@/components/admin/T';
import { PreviewModal } from '@/components/admin/shared/PreviewModal';
import { OrderedSections } from '@/components/page-builder/renderer/OrderedSections';
import { fixedSectionRenderers, HOME_NEWS_LIMIT } from '@/components/homepage/fixed-sections';
import { resolveHomeSectionOrder } from '@/lib/homepage/section-order';
import { newsService } from '@/services/news';
import { serviceLocationService } from '@/services/service-location-service';
import type { HomePageConfig } from '@/lib/types/homepage';
import type { ServiceLocation } from '@/lib/types/service-location';
import type { NewsItem } from '@/lib/types/news';

interface HomePagePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** The in-progress (not yet saved) editor state — previewed exactly as a visitor would see it if saved now. */
  config: HomePageConfig;
}

/** The two feed sections (Service & Support, News) aren't part of this config, so the preview fetches
 *  them itself the same way the public homepage does, once, the first time it opens. */
function useFeedPreview(isOpen: boolean) {
  const [feed, setFeed] = useState<{ news: NewsItem[]; locations: ServiceLocation[] } | null>(null);
  useEffect(() => {
    if (!isOpen || feed) return;
    Promise.all([newsService.getNews('en', undefined, HOME_NEWS_LIMIT), serviceLocationService.getServiceLocations()])
      .then(([news, locations]) => setFeed({ news, locations }))
      .catch(() => setFeed({ news: [], locations: [] }));
  }, [isOpen, feed]);
  return feed ?? { news: [], locations: [] };
}

/**
 * Renders the same client components the public homepage uses, fed with the admin's current unsaved state,
 * so "Preview" shows the real page layout and animations rather than a static mockup.
 */
export const HomePagePreviewModal: React.FC<HomePagePreviewModalProps> = ({ isOpen, onClose, config }) => {
  const { news, locations } = useFeedPreview(isOpen);
  const order = resolveHomeSectionOrder(config.sectionOrder, config.customSections);
  const renderers = fixedSectionRenderers(config, news, locations);

  return (
    <PreviewModal isOpen={isOpen} onClose={onClose} title={<T id="home.previewTitle" />}>
      <OrderedSections order={order} renderers={renderers} customSections={config.customSections} locale="en" />
    </PreviewModal>
  );
};

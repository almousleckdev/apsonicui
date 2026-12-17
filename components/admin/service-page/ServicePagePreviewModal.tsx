'use client';

import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { T } from '@/components/admin/T';
import { PreviewModal } from '@/components/admin/shared/PreviewModal';
import { OrderedSections } from '@/components/page-builder/renderer/OrderedSections';
import { fixedServiceRenderers } from '@/components/service-page/fixed-sections';
import { resolveServiceSectionOrder } from '@/lib/service-page/section-order';
import { resolveFeatureCards } from '@/lib/service-page/feature-cards';
import { resolveFaq } from '@/lib/service-page/faq';
import { categoryService, type CategoryItem } from '@/services/category';
import { serviceLocationService } from '@/services/service-location-service';
import type { ServicePageConfig } from '@/lib/types/service-page';
import type { ServiceLocation } from '@/lib/types/service-location';

interface ServicePagePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** The in-progress (not yet saved) editor state — previewed exactly as a visitor would see it if saved now. */
  config: ServicePageConfig;
}

/** Feature cards need categories, and Branch Offices needs locations — neither lives in this config, so
 *  the preview fetches them itself the same way the public /services page does, once, the first time it opens. */
function useServiceFeedPreview(isOpen: boolean) {
  const [feed, setFeed] = useState<{ categories: CategoryItem[]; locations: ServiceLocation[] } | null>(null);
  useEffect(() => {
    if (!isOpen || feed) return;
    Promise.all([categoryService.getPublicCategories().catch(() => [] as CategoryItem[]), serviceLocationService.getServiceLocations()])
      .then(([categories, locations]) => setFeed({ categories, locations }))
      .catch(() => setFeed({ categories: [], locations: [] }));
  }, [isOpen, feed]);
  return feed ?? { categories: [], locations: [] };
}

/**
 * Renders the same blocks the public /services page uses, fed with the admin's current unsaved state,
 * so "Preview" shows the real page layout rather than a static mockup — the same pattern Home Page uses.
 */
export const ServicePagePreviewModal: React.FC<ServicePagePreviewModalProps> = ({ isOpen, onClose, config }) => {
  const { categories, locations } = useServiceFeedPreview(isOpen);
  const t = useTranslations('services');
  const locale = 'en';

  const hero = {
    title: config.hero.titleEn,
    subtitle: config.hero.subtitleEn,
    highlight: config.hero.highlightEn ?? '',
    backgroundImage: config.hero.backgroundImage,
  };
  const cards = resolveFeatureCards(config.featureCards, categories, locale);
  const offices = locations.filter((l) => l.active);
  const faqs = config.faqs.map((f) => ({ id: f.id, ...resolveFaq(f, locale) }));

  const order = resolveServiceSectionOrder(config.sectionOrder, config.customSections);
  const renderers = fixedServiceRenderers({ hero, cards, offices, faqs, locale, t });

  return (
    <PreviewModal isOpen={isOpen} onClose={onClose} title={<T id="servicePage.previewTitle" />}>
      <OrderedSections order={order} renderers={renderers} customSections={config.customSections} locale={locale} />
    </PreviewModal>
  );
};

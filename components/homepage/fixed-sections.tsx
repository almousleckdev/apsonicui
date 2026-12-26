import React from 'react';
import { VideoHero } from '@/components/shared/video-hero';
import { RecommendedModels } from '@/components/features/recommended-models';
import { CategoryCarousel } from '@/components/features/category-carousel';
import { ServiceSupport } from '@/components/features/service-support';
import { VoicesSection } from '@/components/features/voices-section';
import { NewsSection } from '@/components/features/news-section';
import { ScrollReveal } from '@/components/ui/scroll-reveal';
import type { HomeFixedSectionKey } from '@/lib/homepage/section-order';
import type { HomePageConfig } from '@/lib/types/homepage';
import type { ServiceLocation } from '@/lib/types/service-location';
import type { NewsItem } from '@/lib/types/news';

const NEWS_LIMIT = 3;

/**
 * One renderer per built-in homepage block, keyed the same as {@link HomeFixedSectionKey}. Shared by the
 * public homepage and the admin's "Preview" modal, so dragging a block in the admin shows up exactly the
 * same way in both — one definition of what each block looks like, not two that can drift apart.
 */
export function fixedSectionRenderers(
  config: HomePageConfig,
  news: NewsItem[],
  locations: ServiceLocation[],
): Record<HomeFixedSectionKey, () => React.ReactNode> {
  return {
    hero: () => config.visibility.showHero && <VideoHero initialConfig={config.hero} />,
    recommendedModels: () => config.visibility.showRecommendedModels && (
      <ScrollReveal variant="fadeUp" delay={0.1}><RecommendedModels initialConfig={config.recommendedModels} /></ScrollReveal>
    ),
    categories: () => config.visibility.showCategoryCarousel && (
      <ScrollReveal variant="fadeUp" delay={0.15}><CategoryCarousel initialConfig={config.categories} /></ScrollReveal>
    ),
    serviceSupport: () => config.visibility.showServiceSupport && (
      <ScrollReveal variant="fadeUp" delay={0.1}><ServiceSupport initialLocations={locations} /></ScrollReveal>
    ),
    testimonials: () => config.visibility.showVoices && (
      <ScrollReveal variant="fadeUp" delay={0.1}><VoicesSection initialConfig={config.testimonials} /></ScrollReveal>
    ),
    news: () => config.visibility.showNews && news.length > 0 && (
      <ScrollReveal variant="fadeUp" delay={0.1}><NewsSection news={news} limit={NEWS_LIMIT} /></ScrollReveal>
    ),
  };
}

export { NEWS_LIMIT as HOME_NEWS_LIMIT };

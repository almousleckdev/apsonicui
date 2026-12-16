import { VideoHero } from "@/components/shared/video-hero";
import { RecommendedModels } from "@/components/features/recommended-models";
import { CategoryCarousel } from "@/components/features/category-carousel";
import { ServiceSupport } from "@/components/features/service-support";
import { VoicesSection } from "@/components/features/voices-section";
import { NewsSection } from "@/components/features/news-section";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { newsService } from "@/services/news";
import { homepageService } from "@/services/homepage-service";
import { serviceLocationService } from "@/services/service-location-service";
import { locales } from "@/lib/i18n/locales";
import { PageRenderer } from "@/components/page-builder/renderer/PageRenderer";
import type { Locale } from "@/lib/page-builder/types";

const HOME_NEWS_LIMIT = 3;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

interface PageProps {
  params: Promise<{ locale: string }>;
}

export default async function Home({ params }: PageProps) {
  const { locale } = await params;
  
  const [news, config, locations] = await Promise.all([
    newsService.getNews(locale, undefined, HOME_NEWS_LIMIT),
    homepageService.getHomepageConfig(),
    serviceLocationService.getServiceLocations(),
  ]);

  return (
    <main className="relative bg-white space-y-0 w-full min-h-screen">
      {/* 1. Header slideshow */}
      <VideoHero initialConfig={config.hero} />

      {/* 2. Bike Featured Carousel */}
      <ScrollReveal variant="fadeUp" delay={0.1}>
        <RecommendedModels initialConfig={config.recommendedModels} />
      </ScrollReveal>

      {/* 3. Category Lineup Slider */}
      <ScrollReveal variant="fadeUp" delay={0.15}>
        <CategoryCarousel initialConfig={config.categories} />
      </ScrollReveal>

      {/* 4. Interactive Locator */}
      <ScrollReveal variant="fadeUp" delay={0.1}>
        <ServiceSupport initialLocations={locations} />
      </ScrollReveal>

      {/* 5. Client Testimonials (managed in the admin: Home Page > Testimonials) */}
      {config.visibility.showVoices && (
        <ScrollReveal variant="fadeUp" delay={0.1}>
          <VoicesSection initialConfig={config.testimonials} />
        </ScrollReveal>
      )}

      {/* 6. Blog & News Center */}
      <ScrollReveal variant="fadeUp" delay={0.1}>
        <NewsSection news={news} limit={HOME_NEWS_LIMIT} />
      </ScrollReveal>

      {/* 7. Additional sections (managed in the admin: Home Page > Additional sections) */}
      {config.customSections.length > 0 && (
        <PageRenderer document={{ schemaVersion: 1, meta: {}, seo: {}, sections: config.customSections }} locale={locale as Locale} />
      )}
    </main>
  );
}

import React from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { newsService } from "@/services/news";
import { homepageService } from "@/services/homepage-service";
import { serviceLocationService } from "@/services/service-location-service";
import { locales } from "@/lib/i18n/locales";
import { OrderedSections } from "@/components/page-builder/renderer/OrderedSections";
import { resolveHomeSectionOrder } from "@/lib/homepage/section-order";
import { fixedSectionRenderers, HOME_NEWS_LIMIT } from "@/components/homepage/fixed-sections";
import type { Locale } from "@/lib/page-builder/types";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata.home" });
  return { title: t("title"), description: t("description") };
}

export default async function Home({ params }: PageProps) {
  const { locale } = await params;

  const [news, config, locations] = await Promise.all([
    newsService.getNews(locale, undefined, HOME_NEWS_LIMIT),
    homepageService.getHomepageConfig(),
    serviceLocationService.getServiceLocations(),
  ]);

  const order = resolveHomeSectionOrder(config.sectionOrder, config.customSections);
  const renderers = fixedSectionRenderers(config, news, locations);

  return (
    <main className="relative bg-white space-y-0 w-full min-h-screen">
      {/* Every homepage block, built-in and custom, in the order chosen in the admin (Home Page editor). */}
      <OrderedSections order={order} renderers={renderers} customSections={config.customSections} locale={locale as Locale} />
    </main>
  );
}

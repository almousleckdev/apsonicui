import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { servicePageService } from "@/services/service-page-service";
import { serviceLocationService } from "@/services/service-location-service";
import { categoryService, type CategoryItem } from "@/services/category";
import { resolveFaq } from "@/lib/service-page/faq";
import { resolveFeatureCards } from "@/lib/service-page/feature-cards";
import { OrderedSections } from "@/components/page-builder/renderer/OrderedSections";
import { resolveServiceSectionOrder } from "@/lib/service-page/section-order";
import { fixedServiceRenderers } from "@/components/service-page/fixed-sections";

// Dynamic translation-based metadata generation
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata.services" });
  return {
    title: t("title"),
    description: t("description"),
  };
}

interface ServicesPageProps {
  params: Promise<{ locale: string }>;
}

type TextLocale = "en" | "fr" | "zh";

function localeOf(locale: string): TextLocale {
  return locale === "fr" || locale === "zh" ? locale : "en";
}

/** English-fallback text resolution, matching lib/service-page/faq.ts's rule for every other admin-edited field. */
function pick(byLocale: Partial<Record<TextLocale, string | undefined>>, locale: string): string {
  const wanted = localeOf(locale);
  return (byLocale[wanted] ?? "").trim() || (byLocale.en ?? "").trim();
}

export default async function ServicesPage({ params }: ServicesPageProps) {
  const { locale } = await params;

  const t = await getTranslations("services");
  const [config, locations, categories] = await Promise.all([
    servicePageService.getServicePageConfig(),
    serviceLocationService.getServiceLocations(),
    categoryService.getPublicCategories().catch(() => [] as CategoryItem[]),
  ]);

  const hero = {
    title: pick({ en: config.hero.titleEn, fr: config.hero.titleFr, zh: config.hero.titleZh }, locale),
    subtitle: pick({ en: config.hero.subtitleEn, fr: config.hero.subtitleFr, zh: config.hero.subtitleZh }, locale),
    highlight: pick({ en: config.hero.highlightEn, fr: config.hero.highlightFr, zh: config.hero.highlightZh }, locale),
    backgroundImage: config.hero.backgroundImage,
  };

  const cards = resolveFeatureCards(config.featureCards, categories, locale);
  const offices = locations.filter((l) => l.active);
  const faqs = config.faqs.map((f) => ({ id: f.id, ...resolveFaq(f, locale) }));

  const order = resolveServiceSectionOrder(config.sectionOrder, config.customSections);
  const renderers = fixedServiceRenderers({ hero, cards, offices, faqs, locale, t });

  return (
    <main className="min-h-screen bg-zinc-50 pb-20 select-none">
      {/* Every /services block, built-in and custom, in the order chosen in the admin (Service Page editor). */}
      <OrderedSections order={order} renderers={renderers} customSections={config.customSections} locale={localeOf(locale)} />
    </main>
  );
}

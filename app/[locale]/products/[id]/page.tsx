import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ProductHero } from "@/components/products/detail/ProductHero";
import { ProductKeyFeatures } from "@/components/products/detail/ProductKeyFeatures";
import { ProductStorySplit } from "@/components/products/detail/ProductStorySplit";
import { ProductSpecBanner } from "@/components/products/detail/ProductSpecBanner";
import { ProductTechSpecs } from "@/components/products/detail/ProductTechSpecs";
import { ProductAestheticSection } from "@/components/products/detail/ProductAestheticSection";
import { ProductViewTracker } from "@/components/products/detail/ProductViewTracker";
import { productService } from "@/services/product";
import type { ProductDetailData } from "@/lib/data/product-detail";
import { toKeySpec } from "@/lib/products/spec-values";
import { resolveProductText } from "@/lib/products/resolve-product-text";
import { PageRenderer } from "@/components/page-builder/renderer/PageRenderer";
import type { Locale } from "@/lib/page-builder/types";

interface ProductDetailPageProps {
  params: Promise<{
    id: string;
    locale: string;
  }>;
}

/**
 * Resolves the page content from the backend. Null when there is no such published product (the page is then a 404);
 * throws when the backend cannot be reached, so an outage shows the error page and never another model's content.
 */
async function resolveProductDetail(
  id: string,
  locale: string
): Promise<ProductDetailData | null> {
  const liveDetail = await productService.getProductDetail(id, locale);
  if (!liveDetail) return null;
  const modelName = resolveProductText({ en: liveDetail.modelName, fr: liveDetail.modelNameFr, zh: liveDetail.modelNameZh }, locale);

  // 1. Hero Section
  const hero = {
    headlineLines: [
      { text: modelName, color: 'brand' as const },
      { text: 'POWER & RELIABILITY', color: 'white' as const },
    ],
    left: liveDetail.coverImageUrl,
    middle: liveDetail.coverImageUrl,
    // Only the admin-uploaded hero image belongs here — no fallback to the cover or any
    // other field, so a missing hero image hides the section instead of showing the wrong picture.
    rider: liveDetail.heroImageUrl,
  };

  // 2. Key Features Section
  const performanceCards = (liveDetail.performanceCards ?? []).map((card) => ({
    image: card.imageUrl,
    label: resolveProductText({ en: card.label, fr: card.labelFr, zh: card.labelZh }, locale),
    highlight: resolveProductText({ en: card.highlight, fr: card.highlightFr, zh: card.highlightZh }, locale),
    note: resolveProductText({ en: card.note, fr: card.noteFr, zh: card.noteZh }, locale),
  }));
  const keyFeatures = [
    {
      title: resolveProductText({ en: liveDetail.performanceTitle, fr: liveDetail.performanceTitleFr, zh: liveDetail.performanceTitleZh }, locale),
      subtitle: resolveProductText({ en: liveDetail.performanceSubtitle, fr: liveDetail.performanceSubtitleFr, zh: liveDetail.performanceSubtitleZh }, locale),
      image: liveDetail.performanceImageUrl,
      cards: performanceCards,
      layout: "below" as const,
    },
  ];

  // 3. Color Variants Section (placed right after Key Features Picture)
  const storySplit = {
    title: resolveProductText({ en: liveDetail.storyTitle, fr: liveDetail.storyTitleFr, zh: liveDetail.storyTitleZh }, locale) || modelName,
    description:
      resolveProductText({ en: liveDetail.storyDescription, fr: liveDetail.storyDescriptionFr, zh: liveDetail.storyDescriptionZh }, locale) ||
      `${modelName} — Built for reliability, optimal fuel economy, and exceptional durability across all terrains.`,
    // Admin-uploaded only — no shared stock graphic, so a product without one gets no decoration
    // instead of another model's artwork.
    background: liveDetail.storyBackgroundImage || "",
    // No admin colors uploaded means no color-variant section — the component already
    // hides itself when `variants` is empty, so no synthetic placeholder variant here.
    variants: liveDetail.colors?.length > 0
      ? liveDetail.colors.map((c) => ({
          id: String(c.id || c.colorName),
          colorLabel: c.colorName,
          dotColor: c.hexCode,
          image: c.imageUrl,
        }))
      : [],
  };

  // 4. Middle Specification Section Banners (Section 3, 4, 5...)
  // Only banners the admin actually gave an image for are shown — a banner with no
  // image is dropped rather than filled in with a stock photo.
  const specBanners = (liveDetail.specBanners || [])
    .filter((b) => b.imageUrl)
    .map((b, i) => ({
      id: String(b.id || i),
      background: b.imageUrl,
      align: "left" as const,
      titleLines: [resolveProductText({ en: b.title, fr: b.titleFr, zh: b.titleZh }, locale) || `SPECIFICATION ${i + 1}`],
      description: resolveProductText({ en: b.description, fr: b.descriptionFr, zh: b.descriptionZh }, locale),
      metric: b.metricLabel ? {
        label: b.metricLabel,
        value: Number(b.metricValue) || 0,
        unit: b.metricUnit || "",
      } : undefined,
    }));

  // 5. Technical Specifications Table (Key Metrics + Full Specs)
  const techSpecs = {
    // Only what the admin entered: a product without specs shows no table rather than made-up figures.
    keySpecs: (liveDetail.specs ?? [])
      .filter((s) => s.isKeyMetric)
      .map((s) => toKeySpec(s.specKey, s.specValue, s.unit))
      .filter((s) => s !== null),
    fullSpecs: (liveDetail.specs ?? []).map((s) => ({
      label: s.specKey,
      value: s.unit ? `${s.specValue} ${s.unit}` : s.specValue,
    })),
  };

  // 6. User Reviews List
  const reviews = (liveDetail.reviews ?? []).map((r) => ({
    id: String(r.id),
    author: r.authorName,
    comment: r.comment,
    content: r.comment,
    date: r.reviewDate || "",
    rating: r.rating || 5,
  }));

  return {
    id: liveDetail.slug,
    numericId: liveDetail.id,
    hero,
    keyFeatures,
    storySplit,
    banners: specBanners,
    specBanners,
    aestheticDesign: {
      title: resolveProductText({ en: liveDetail.aestheticTitle, fr: liveDetail.aestheticTitleFr, zh: liveDetail.aestheticTitleZh }, locale) || "Aesthetic Design",
      subtitle: resolveProductText({ en: liveDetail.aestheticSubtitle, fr: liveDetail.aestheticSubtitleFr, zh: liveDetail.aestheticSubtitleZh }, locale) || "Modern & Sleek",
      backgroundImage: liveDetail.aestheticBgImage || "",
      images: (liveDetail.aestheticImages ?? []).filter(Boolean),
    },
    reviews,
    techSpecs,
    customSections: liveDetail.customSections ?? [],
  };
}

export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  const { id, locale } = await params;
  const product = await productService.getProductDetail(id, locale);
  if (!product) notFound();

  const name = resolveProductText({ en: product.modelName, fr: product.modelNameFr, zh: product.modelNameZh }, locale);
  const category = locale === "zh" || locale === "fr" ? undefined : product.categoryName;
  const t = await getTranslations({ locale, namespace: "metadata.product" });
  const description =
    resolveProductText({ en: product.storyDescription, fr: product.storyDescriptionFr, zh: product.storyDescriptionZh }, locale) ||
    t("description", { name });

  return {
    title: category ? `${name} ${category} - APSONIC` : `${name} - APSONIC`,
    description,
    openGraph: { title: `${name} - APSONIC`, description, images: product.coverImageUrl ? [{ url: product.coverImageUrl }] : undefined },
  };
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { id, locale } = await params;
  const content = await resolveProductDetail(id, locale);

  if (!content) {
    notFound();
  }

  return (
    <main className="bg-zinc-950 min-h-screen">
      {content.numericId != null && <ProductViewTracker productId={content.numericId} />}

      {/* The model name is drawn into the hero picture; this is the same heading for search engines and screen readers. */}
      <h1 className="sr-only">{content.hero.headlineLines[0].text}</h1>

      {/* 1. Hero Section: Top Full-Bleed Parallax Picture */}
      <ProductHero content={content.hero} productId={content.id} />

      {/* 2. Key Features Section: Performance Full-Bleed Picture */}
      <ProductKeyFeatures content={content.keyFeatures} />

      {/* 3. Colors & Variants Section (Before Specification Section Banners) */}
      <ProductStorySplit content={content.storySplit} productId={content.id} />

      {/* 4. Section 3, 4, 5 Full-Bleed Picture Banners */}
      {content.specBanners.map((banner, i: number) => (
        <ProductSpecBanner key={banner.id || i} content={banner} productId={content.id} />
      ))}

      {/* 5. Textured Aesthetic Design: two admin-uploaded photos side by side */}
      <ProductAestheticSection content={content.aestheticDesign} />

      {/* 6. Typed Product Technical Specifications Grid Table */}
      {(content.techSpecs.keySpecs.length > 0 || content.techSpecs.fullSpecs.length > 0) && (
        <ProductTechSpecs content={content.techSpecs} />
      )}

      {/* 7. Additional sections (managed in the admin: Products > a product's "Additional sections" tab) */}
      {content.customSections.length > 0 && (
        <PageRenderer document={{ schemaVersion: 1, meta: {}, seo: {}, sections: content.customSections }} locale={locale as Locale} standalone={false} />
      )}
    </main>
  );
}

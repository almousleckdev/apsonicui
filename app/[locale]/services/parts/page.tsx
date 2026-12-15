import React from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ServiceDetailPage } from "@/components/service/ServiceDetailPage";
import { buildCategoryDataMap } from "@/lib/service/build-category-data";
import { categoryService, type CategoryItem } from "@/services/category";
import { productService, type ProductListItem } from "@/services/product";
import { servicePageService } from "@/services/service-page-service";

// Dynamic translation-based metadata generation
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata.parts" });
  return {
    title: t("title"),
    description: t("description"),
  };
}

interface PartsPageProps {
  params: Promise<{ locale: string }>;
}

const HERO_IMAGE = "/products/AP150ZH-20 SPORT (1).png";

export default async function PartsPage({ params }: PartsPageProps) {
  const { locale } = await params;

  const [allCategories, config] = await Promise.all([
    categoryService.getPublicCategories().catch(() => [] as CategoryItem[]),
    servicePageService.getServicePageConfig(),
  ]);
  const categories = allCategories.filter((c) => c.parentType === "three-wheeler");

  const productsByCategorySlug: Record<string, ProductListItem[]> = {};
  await Promise.all(
    categories.map(async (category) => {
      productsByCategorySlug[category.slug] = await productService.getProducts({ category: category.slug, size: 50 });
    })
  );

  const data = buildCategoryDataMap(categories, config.categoryContent, productsByCategorySlug, locale, HERO_IMAGE);

  return (
    <ServiceDetailPage
      title={locale === "zh" ? "三轮车与沙滩车" : locale === "fr" ? "Tricycle & Quad" : "Tricycle & ATV"}
      data={data}
      heroImage={HERO_IMAGE}
      heroColor="#09090b"
      accentColor="#1fa84f"
    />
  );
}

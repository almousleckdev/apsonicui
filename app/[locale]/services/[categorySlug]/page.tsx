import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ServiceDetailPage } from "@/components/service/ServiceDetailPage";
import { buildCategoryDataMap } from "@/lib/service/build-category-data";
import { isServiceCategory } from "@/lib/service-page/feature-cards";
import { categoryService } from "@/services/category";
import { productService } from "@/services/product";
import { servicePageService } from "@/services/service-page-service";

interface CategoryPageProps {
  params: Promise<{ locale: string; categorySlug: string }>;
}

const FALLBACK_IMAGE = "/products/AP110-A-PLUS(白).png";

async function loadCategory(categorySlug: string) {
  const category = await categoryService.getCategory(categorySlug).catch(() => null);
  if (!category || !isServiceCategory(category)) return null;
  return category;
}

function titleFor(category: { nameEn?: string; nameFr?: string; nameZh?: string; slug: string }, locale: string) {
  const byLocale = { en: category.nameEn, fr: category.nameFr, zh: category.nameZh } as const;
  const wanted = locale === "fr" || locale === "zh" ? locale : "en";
  return byLocale[wanted] || category.nameEn || category.slug;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { locale, categorySlug } = await params;
  const category = await loadCategory(categorySlug);
  if (!category) {
    return { title: "Not Found - APSONIC" };
  }
  return { title: `${titleFor(category, locale)} - APSONIC` };
}

export default async function CategoryServicePage({ params }: CategoryPageProps) {
  const { locale, categorySlug } = await params;

  const category = await loadCategory(categorySlug);
  if (!category) notFound();

  const [config, products] = await Promise.all([
    servicePageService.getServicePageConfig(),
    productService.getProducts({ category: category.slug, size: 50 }),
  ]);

  const fallbackImage = category.imageUrl || FALLBACK_IMAGE;
  const map = buildCategoryDataMap([category], config.categoryContent, { [category.slug]: products }, locale, fallbackImage);

  return (
    <ServiceDetailPage
      title={titleFor(category, locale)}
      data={map[category.slug] ?? null}
      heroImage={fallbackImage}
      heroColor="#09090b"
      accentColor="#1fa84f"
    />
  );
}

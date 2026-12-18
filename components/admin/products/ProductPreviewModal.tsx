'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useLocale } from 'next-intl';
import { T } from '@/components/admin/T';
import { ProductHero } from '@/components/products/detail/ProductHero';
import { ProductKeyFeatures } from '@/components/products/detail/ProductKeyFeatures';
import { ProductStorySplit } from '@/components/products/detail/ProductStorySplit';
import { ProductSpecBanner } from '@/components/products/detail/ProductSpecBanner';
import { ProductTechSpecs } from '@/components/products/detail/ProductTechSpecs';
import { ProductAestheticSection } from '@/components/products/detail/ProductAestheticSection';
import { PageRenderer } from '@/components/page-builder/renderer/PageRenderer';
import { resolveProductText } from '@/lib/products/resolve-product-text';
import type { CreateProductPayload } from '@/services/product';
import type { Locale } from '@/lib/page-builder/types';

interface ProductPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** The in-progress (not yet saved) product form state — previewed exactly as a visitor would see it if saved now. */
  formData: CreateProductPayload;
  /** The language tab the admin currently has open in the form — the preview shows that language's text, not the admin route's own URL locale. */
  previewLocale?: Locale;
}

/**
 * Renders the same client components the public product page uses, fed with the admin's current unsaved form
 * state, so "Preview" shows the real page layout instead of a static mockup — same pattern as HomePagePreviewModal.
 */
export const ProductPreviewModal: React.FC<ProductPreviewModalProps> = ({ isOpen, onClose, formData, previewLocale }) => {
  const urlLocale = useLocale();
  const locale = previewLocale ?? urlLocale;

  const modelName = resolveProductText({ en: formData.modelName, fr: formData.modelNameFr, zh: formData.modelNameZh }, locale);

  const hero = {
    headlineLines: [
      { text: modelName, color: 'brand' as const },
      { text: 'POWER & RELIABILITY', color: 'white' as const },
    ],
    left: formData.coverImageUrl,
    middle: formData.coverImageUrl,
    rider: formData.heroImageUrl,
  };

  const performanceCards = (formData.performanceCards ?? []).map((card) => ({
    image: card.imageUrl,
    label: resolveProductText({ en: card.label, fr: card.labelFr, zh: card.labelZh }, locale),
    highlight: resolveProductText({ en: card.highlight, fr: card.highlightFr, zh: card.highlightZh }, locale),
    note: resolveProductText({ en: card.note, fr: card.noteFr, zh: card.noteZh }, locale),
  }));

  const keyFeatures = [
    {
      title: resolveProductText({ en: formData.performanceTitle, fr: formData.performanceTitleFr, zh: formData.performanceTitleZh }, locale),
      subtitle: resolveProductText({ en: formData.performanceSubtitle, fr: formData.performanceSubtitleFr, zh: formData.performanceSubtitleZh }, locale),
      image: formData.performanceImageUrl,
      cards: performanceCards,
      layout: 'below' as const,
    },
  ];

  const storySplit = {
    title: resolveProductText({ en: formData.storyTitle, fr: formData.storyTitleFr, zh: formData.storyTitleZh }, locale) || modelName,
    description:
      resolveProductText({ en: formData.storyDescription, fr: formData.storyDescriptionFr, zh: formData.storyDescriptionZh }, locale) ||
      `${modelName} — Built for reliability, optimal fuel economy, and exceptional durability across all terrains.`,
    background: formData.storyBackgroundImage || '',
    variants: (formData.colors || []).map((c, i) => ({
      id: String(c.id ?? c.colorName ?? i),
      colorLabel: c.colorName,
      dotColor: c.hexCode,
      image: c.imageUrl,
    })),
  };

  const specBanners = (formData.specBanners || [])
    .filter((b) => b.imageUrl)
    .map((b, i) => ({
      id: String(b.id ?? i),
      background: b.imageUrl,
      align: 'left' as const,
      titleLines: [resolveProductText({ en: b.title, fr: b.titleFr, zh: b.titleZh }, locale) || `SPECIFICATION ${i + 1}`],
      description: resolveProductText({ en: b.description, fr: b.descriptionFr, zh: b.descriptionZh }, locale),
      metric: b.metricLabel ? { label: b.metricLabel, value: Number(b.metricValue) || 0, unit: b.metricUnit || '' } : undefined,
    }));

  const techSpecs = {
    keySpecs: (formData.specs || []).filter((s) => s.isKeyMetric).map((s) => ({ label: s.specKey, value: Number(s.specValue) || 0, unit: s.unit })),
    fullSpecs: (formData.specs || []).map((s) => ({ label: s.specKey, value: s.unit ? `${s.specValue} ${s.unit}` : s.specValue })),
  };

  const aestheticDesign = {
    title: resolveProductText({ en: formData.aestheticTitle, fr: formData.aestheticTitleFr, zh: formData.aestheticTitleZh }, locale) || 'Aesthetic Design',
    subtitle: resolveProductText({ en: formData.aestheticSubtitle, fr: formData.aestheticSubtitleFr, zh: formData.aestheticSubtitleZh }, locale) || 'Modern & Sleek',
    backgroundImage: formData.aestheticBgImage || '',
    images: (formData.aestheticImages ?? []).filter(Boolean),
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex flex-col bg-zinc-900/60"
          onClick={onClose}
        >
          {/* Full-bleed, no outer margin or rounded corners: the point of this preview is to show the real
              page layout at its real width — padding here would make a full-width hero look narrower than
              it actually is on the live page. */}
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.99 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-zinc-950 shadow-2xl"
          >
            {/* An explicit white toolbar: the shell behind it is now dark (not white) so that any hairline
                sub-pixel gap between the page's own sections — mostly dark — shows dark, not a stray
                white sliver, while this bar itself still reads as a normal light UI control. */}
            <div className="flex items-center justify-between gap-3 border-b border-zinc-100 bg-white px-4 py-3 shrink-0">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                <T id="products.previewTitle" />
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close preview"
                className="inline-flex items-center justify-center rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <main className="relative w-full bg-zinc-950">
                <ProductHero content={hero} productId="preview" />
                <ProductKeyFeatures content={keyFeatures} />
                <ProductStorySplit content={storySplit} productId="preview" />
                {specBanners.map((banner) => (
                  <ProductSpecBanner key={banner.id} content={banner} productId="preview" />
                ))}
                <ProductAestheticSection content={aestheticDesign} />
                <ProductTechSpecs content={techSpecs} />
                {(formData.customSections?.length ?? 0) > 0 && (
                  <PageRenderer
                    document={{ schemaVersion: 1, meta: {}, seo: {}, sections: formData.customSections ?? [] }}
                    locale={locale as Locale}
                    standalone={false}
                  />
                )}
              </main>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { T } from '@/components/admin/T';
import { VideoHero } from '@/components/shared/video-hero';
import { RecommendedModels } from '@/components/features/recommended-models';
import { CategoryCarousel } from '@/components/features/category-carousel';
import { VoicesSection } from '@/components/features/voices-section';
import type { HomePageConfig } from '@/lib/types/homepage';

interface HomePagePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** The in-progress (not yet saved) editor state — previewed exactly as a visitor would see it if saved now. */
  config: HomePageConfig;
}

/**
 * Renders the same client components the public homepage uses, fed with the admin's current unsaved state,
 * so "Preview" shows the real page layout and animations rather than a static mockup.
 */
export const HomePagePreviewModal: React.FC<HomePagePreviewModalProps> = ({ isOpen, onClose, config }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex flex-col bg-zinc-900/60 p-3 sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.99 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3 shrink-0">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                <T id="home.previewTitle" />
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
              <main className="relative w-full bg-white">
                <VideoHero initialConfig={config.hero} />
                <RecommendedModels initialConfig={config.recommendedModels} />
                <CategoryCarousel initialConfig={config.categories} />
                {config.visibility.showVoices && (
                  <VoicesSection initialConfig={config.testimonials} />
                )}
              </main>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

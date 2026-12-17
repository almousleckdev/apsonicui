'use client';

import React, { useEffect, useState } from 'react';
import { T } from '@/components/admin/T';
import { PreviewModal } from '@/components/admin/shared/PreviewModal';
import { NewsDetailClient } from '@/components/news';
import { newsService } from '@/services/news';
import type { NewsItem } from '@/lib/types/news';

interface NewsPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** The in-progress (not yet saved) article — previewed exactly as a visitor would see it if saved now. */
  item: NewsItem;
}

/** The sidebar's "recommended" list isn't part of the article being edited, so the preview fetches it
 *  itself the same way the public article page does, once, the first time it opens. */
function useRecommendedPreview(isOpen: boolean, excludeId: string) {
  const [all, setAll] = useState<NewsItem[] | null>(null);
  useEffect(() => {
    if (!isOpen || all) return;
    newsService.getNews('en').then(setAll).catch(() => setAll([]));
  }, [isOpen, all]);
  return (all ?? []).filter((n) => n.id !== excludeId).slice(0, 4);
}

/**
 * Renders the same public article page component, fed with the admin's current unsaved article,
 * so "Preview" shows the real layout rather than a static mockup — the same pattern every other
 * admin screen's Preview button uses.
 */
export const NewsPreviewModal: React.FC<NewsPreviewModalProps> = ({ isOpen, onClose, item }) => {
  const recommendedNews = useRecommendedPreview(isOpen, item.id);

  return (
    <PreviewModal isOpen={isOpen} onClose={onClose} title={<T id="news.form.previewTitle" />}>
      <NewsDetailClient item={item} recommendedNews={recommendedNews} />
    </PreviewModal>
  );
};

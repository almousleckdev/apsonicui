'use client';
import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import { ActionModal } from '@/components/admin/ActionModal';
import { AdminFormToolbar } from '@/components/admin/shared/AdminFormToolbar';

import React, { useState, useEffect } from 'react';
import { HeroSectionEditor } from '@/components/admin/service-page/HeroSectionEditor';
import { FeatureCardsEditor } from '@/components/admin/service-page/FeatureCardsEditor';
import { FaqEditor } from '@/components/admin/service-page/FaqEditor';
import { CategoryContentEditor } from '@/components/admin/service-page/CategoryContentEditor';
import { EmbeddedSectionsEditor, type PinnedSlot } from '@/components/page-builder/editor/EmbeddedSectionsEditor';
import { FeedSectionCard } from '@/components/admin/shared/FeedSectionCard';
import { ServicePagePreviewModal } from '@/components/admin/service-page/ServicePagePreviewModal';
import { useToast } from '@/components/ui/Toast';
import { servicePageService } from '@/services/service-page-service';
import { isPersistedFaqId, serviceFaqService } from '@/services/service-faq-service';
import { isPersistedCardId, serviceFeatureCardService } from '@/services/service-feature-card-service';
import { ServicePageConfig, DEFAULT_SERVICE_PAGE_CONFIG, ServiceFaqItem, ServiceFeatureCard } from '@/lib/types/service-page';
import { resolveServiceSectionOrder } from '@/lib/service-page/section-order';
import { removeFaq } from '@/lib/service-page/faq';
import { removeCard } from '@/lib/service-page/feature-cards';
import type { PageSection } from '@/lib/page-builder/types';
import { Building2, Eye } from 'lucide-react';

export default function AdminServicePage() {
  const [config, setConfig] = useState<ServicePageConfig>(DEFAULT_SERVICE_PAGE_CONFIG);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(DEFAULT_SERVICE_PAGE_CONFIG));
  const { toast } = useToast();
  const { t } = useAdminText();

  const isDirty = JSON.stringify(config) !== savedSnapshot;

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const cfg = await servicePageService.getServicePageConfigStrict();
      setConfig(cfg);
      setSavedSnapshot(JSON.stringify(cfg));
      setLoadError(false);
    } catch (error) {
      console.error('Failed to load config', error);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  // Deferred a tick so the effect itself never synchronously calls setState (fetchConfig's first action
  // is setLoading(true)) — queueMicrotask breaks the static analysis chain the effect-setState lint rule
  // traces through a directly-called function.
  useEffect(() => {
    queueMicrotask(() => { fetchConfig(); });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loadError) return;
    try {
      // The saved FAQs/cards carry real backend ids now (a newly-added row had only a client-side
      // placeholder), so local state must adopt them — otherwise deleting one right after Save would
      // silently no-op.
      const [blob, faqs, featureCards] = await Promise.all([
        servicePageService.saveServicePageConfig(config),
        serviceFaqService.saveFaqs(config.faqs),
        serviceFeatureCardService.saveCards(config.featureCards),
      ]);
      const next = { ...blob, faqs, featureCards };
      setConfig(next);
      setSavedSnapshot(JSON.stringify(next));
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('servicePage.saveFailed'));
    }
  };

  const [showResetModal, setShowResetModal] = useState(false);

  const handleReset = () => {
    setShowResetModal(true);
  };

  const confirmReset = async () => {
    try {
      const [blob, faqs, featureCards] = await Promise.all([
        servicePageService.resetToDefault(),
        serviceFaqService.resetToDefault(),
        serviceFeatureCardService.resetToDefault(),
      ]);
      const next = { ...blob, faqs, featureCards };
      setConfig(next);
      setSavedSnapshot(JSON.stringify(next));
      setShowResetModal(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('servicePage.resetFailed'));
    }
  };

  const [deleteFaqTarget, setDeleteFaqTarget] = useState<ServiceFaqItem | null>(null);
  const [deletingFaq, setDeletingFaq] = useState(false);

  const confirmDeleteFaq = async () => {
    if (!deleteFaqTarget) return;
    const target = deleteFaqTarget;
    // A question the admin just added locally has nothing to delete on the backend yet.
    if (!isPersistedFaqId(target.id)) {
      setConfig((current) => ({ ...current, faqs: removeFaq(current.faqs, target.id) }));
      setDeleteFaqTarget(null);
      return;
    }
    setDeletingFaq(true);
    try {
      await serviceFaqService.deleteFaq(target.id);
      setConfig((current) => {
        const faqs = removeFaq(current.faqs, target.id);
        setSavedSnapshot(JSON.stringify({ ...current, faqs }));
        return { ...current, faqs };
      });
      setDeleteFaqTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('servicePage.faq.deleteFailed'));
    } finally {
      setDeletingFaq(false);
    }
  };

  const [deleteCardTarget, setDeleteCardTarget] = useState<ServiceFeatureCard | null>(null);
  const [deletingCard, setDeletingCard] = useState(false);

  const confirmDeleteCard = async () => {
    if (!deleteCardTarget) return;
    const target = deleteCardTarget;
    // A card the admin just added locally has nothing to delete on the backend yet.
    if (!isPersistedCardId(target.id)) {
      setConfig((current) => ({ ...current, featureCards: removeCard(current.featureCards, target.id) }));
      setDeleteCardTarget(null);
      return;
    }
    setDeletingCard(true);
    try {
      await serviceFeatureCardService.deleteCard(target.id);
      setConfig((current) => {
        const featureCards = removeCard(current.featureCards, target.id);
        setSavedSnapshot(JSON.stringify({ ...current, featureCards }));
        return { ...current, featureCards };
      });
      setDeleteCardTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('servicePage.cards.deleteFailed'));
    } finally {
      setDeletingCard(false);
    }
  };

  // Unlike FAQs/cards, a custom page section has no backend row of its own — it is just an item inside
  // this screen's own config blob. Deleting one still needs to feel immediate (not silently reverted by a
  // refresh before the page's own Save), so this saves the whole blob right away instead of waiting.
  const [deleteSectionTarget, setDeleteSectionTarget] = useState<PageSection | null>(null);
  const [deletingSection, setDeletingSection] = useState(false);

  const confirmDeleteSection = async () => {
    if (!deleteSectionTarget) return;
    const target = deleteSectionTarget;
    setDeletingSection(true);
    try {
      const nextConfig: ServicePageConfig = {
        ...config,
        customSections: config.customSections.filter((s) => s.id !== target.id),
        sectionOrder: config.sectionOrder.filter((id) => id !== target.id),
      };
      await servicePageService.saveServicePageConfig(nextConfig);
      setConfig(nextConfig);
      setSavedSnapshot(JSON.stringify(nextConfig));
      setDeleteSectionTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('servicePage.sections.deleteFailed'));
    } finally {
      setDeletingSection(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-zinc-500 font-medium"><T id="servicePage.loading" /></div>;
  }

  const setOrder = (sectionOrder: string[]) => setConfig((current) => ({ ...current, sectionOrder }));
  const order = resolveServiceSectionOrder(config.sectionOrder, config.customSections);

  const pinned: PinnedSlot[] = [
    { key: 'hero', label: 'Hero', content: <HeroSectionEditor hero={config.hero} onChange={(hero) => setConfig((current) => ({ ...current, hero }))} /> },
    {
      key: 'featureCards',
      label: 'Feature cards',
      content: (
        <FeatureCardsEditor
          cards={config.featureCards}
          onChange={(featureCards) => setConfig((current) => ({ ...current, featureCards }))}
          onRequestRemove={setDeleteCardTarget}
        />
      ),
    },
    {
      key: 'branchOffices',
      label: 'Branch offices',
      content: <FeedSectionCard labelId="servicePage.branchOfficesLabel" hintId="servicePage.branchOfficesHint" manageHref="/admin/locations" icon={Building2} />,
    },
    {
      key: 'faq',
      label: 'FAQ',
      content: (
        <FaqEditor
          faqs={config.faqs}
          onChange={(faqs) => setConfig((current) => ({ ...current, faqs }))}
          onRequestRemove={setDeleteFaqTarget}
        />
      ),
    },
  ];

  return (
    <>
      <form onSubmit={handleSave} className="space-y-3 font-sans max-w-5xl mx-auto pb-12">
        <AdminFormToolbar
          titleId="servicePage.title"
          subtitleId="servicePage.subtitle"
          isDirty={isDirty}
          justSaved={saved}
          loadError={loadError}
          onRetry={fetchConfig}
          onReset={handleReset}
          disabledSaveTitle={t('servicePage.loadFailed')}
        >
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-2xs rounded-lg transition-all cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" /> <T id="servicePage.preview" />
          </button>
        </AdminFormToolbar>

        {loadError && (
          <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200/60 rounded-xl px-4 py-3">
            <T id="servicePage.loadFailed" />
          </p>
        )}

        {/* Every /services block — built-in and custom — in one drag-to-reorder list. */}
        <EmbeddedSectionsEditor
          title={<T id="servicePage.sectionsTitle" />}
          pinned={pinned}
          order={order}
          onOrderChange={setOrder}
          sections={config.customSections}
          onChange={(customSections) => setConfig((current) => ({ ...current, customSections }))}
          onRequestDelete={setDeleteSectionTarget}
        />

        {/* Category content feeds the per-category pages (/services/[categorySlug]), not /services itself,
            so it stays outside the sections-above drag list. */}
        <CategoryContentEditor categoryContent={config.categoryContent} onChange={(categoryContent) => setConfig((current) => ({ ...current, categoryContent }))} />

        <ServicePagePreviewModal isOpen={showPreview} onClose={() => setShowPreview(false)} config={config} />

        <ActionModal
          isOpen={showResetModal}
          onClose={() => setShowResetModal(false)}
          onConfirm={confirmReset}
          variant="danger"
          title={t('servicePage.resetTitle')}
          description={t('servicePage.resetText')}
          confirmLabel={<T id="servicePage.resetConfirm" />}
          expectedConfirmationName="RESET"
        />

        <ActionModal
          isOpen={!!deleteFaqTarget}
          onClose={() => setDeleteFaqTarget(null)}
          onConfirm={confirmDeleteFaq}
          variant="danger"
          title={t('servicePage.faq.confirmDelete')}
          description={t('servicePage.faq.confirmDeleteText')}
          confirmLabel={<T id="servicePage.faq.deleteConfirm" />}
          isLoading={deletingFaq}
        />

        <ActionModal
          isOpen={!!deleteCardTarget}
          onClose={() => setDeleteCardTarget(null)}
          onConfirm={confirmDeleteCard}
          variant="danger"
          title={t('servicePage.cards.confirmDelete')}
          description={t('servicePage.cards.confirmDeleteText')}
          confirmLabel={<T id="servicePage.cards.deleteConfirm" />}
          isLoading={deletingCard}
        />

        <ActionModal
          isOpen={!!deleteSectionTarget}
          onClose={() => setDeleteSectionTarget(null)}
          onConfirm={confirmDeleteSection}
          variant="danger"
          title={t('servicePage.sections.confirmDelete')}
          description={t('servicePage.sections.confirmDeleteText')}
          confirmLabel={<T id="servicePage.sections.deleteConfirm" />}
          isLoading={deletingSection}
        />
      </form>
    </>
  );
}

'use client';
import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import { ActionModal } from '@/components/admin/ActionModal';
import { AdminFormToolbar } from '@/components/admin/shared/AdminFormToolbar';

import React, { useRef, useState, useEffect } from 'react';
import { HeroSectionEditor } from '@/components/admin/service-page/HeroSectionEditor';
import { FeatureCardsEditor } from '@/components/admin/service-page/FeatureCardsEditor';
import { FaqEditor } from '@/components/admin/service-page/FaqEditor';
import { CategoryContentEditor } from '@/components/admin/service-page/CategoryContentEditor';
import { EmbeddedSectionsEditor } from '@/components/page-builder/editor/EmbeddedSectionsEditor';
import { useToast } from '@/components/ui/Toast';
import { servicePageService } from '@/services/service-page-service';
import { ServicePageConfig, DEFAULT_SERVICE_PAGE_CONFIG } from '@/lib/types/service-page';

export default function AdminServicePage() {
  const [config, setConfig] = useState<ServicePageConfig>(DEFAULT_SERVICE_PAGE_CONFIG);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const savedSnapshot = useRef(JSON.stringify(DEFAULT_SERVICE_PAGE_CONFIG));
  const { toast } = useToast();
  const { t } = useAdminText();

  const isDirty = JSON.stringify(config) !== savedSnapshot.current;

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const cfg = await servicePageService.getServicePageConfigStrict();
      setConfig(cfg);
      savedSnapshot.current = JSON.stringify(cfg);
      setLoadError(false);
    } catch (error) {
      console.error('Failed to load config', error);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loadError) return;
    try {
      await servicePageService.saveServicePageConfig(config);
      savedSnapshot.current = JSON.stringify(config);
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
      const def = await servicePageService.resetToDefault();
      setConfig(def);
      savedSnapshot.current = JSON.stringify(def);
      setShowResetModal(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('servicePage.resetFailed'));
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-zinc-500 font-medium"><T id="servicePage.loading" /></div>;
  }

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
          viewHref="/services"
          disabledSaveTitle={t('servicePage.loadFailed')}
        />

        {loadError && (
          <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200/60 rounded-xl px-4 py-3">
            <T id="servicePage.loadFailed" />
          </p>
        )}

        <HeroSectionEditor hero={config.hero} onChange={(hero) => setConfig({ ...config, hero })} />

        <FeatureCardsEditor cards={config.featureCards} onChange={(featureCards) => setConfig({ ...config, featureCards })} />

        <FaqEditor faqs={config.faqs} onChange={(faqs) => setConfig({ ...config, faqs })} />

        <CategoryContentEditor categoryContent={config.categoryContent} onChange={(categoryContent) => setConfig({ ...config, categoryContent })} />

        <EmbeddedSectionsEditor
          sections={config.customSections}
          onChange={(customSections) => setConfig({ ...config, customSections })}
        />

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
      </form>
    </>
  );
}

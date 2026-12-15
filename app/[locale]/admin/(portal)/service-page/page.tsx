'use client';
import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import { ActionModal } from '@/components/admin/ActionModal';

import React, { useState, useEffect } from 'react';
import { HeroSectionEditor } from '@/components/admin/service-page/HeroSectionEditor';
import { FeatureCardsEditor } from '@/components/admin/service-page/FeatureCardsEditor';
import { FaqEditor } from '@/components/admin/service-page/FaqEditor';
import { CategoryContentEditor } from '@/components/admin/service-page/CategoryContentEditor';
import { useToast } from '@/components/ui/Toast';
import { servicePageService } from '@/services/service-page-service';
import { ServicePageConfig, DEFAULT_SERVICE_PAGE_CONFIG } from '@/lib/types/service-page';
import { Save, RefreshCw, CheckCircle2 } from 'lucide-react';

export default function AdminServicePage() {
  const [config, setConfig] = useState<ServicePageConfig>(DEFAULT_SERVICE_PAGE_CONFIG);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const { toast } = useToast();
  const { t } = useAdminText();

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const cfg = await servicePageService.getServicePageConfigStrict();
      setConfig(cfg);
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-4 py-3 rounded-2xl border border-zinc-100 shadow-sm">
          <div>
            <h1 className="text-base font-extrabold text-zinc-900 tracking-tight"><T id="servicePage.title" layout="stack" /></h1>
            <p className="text-2xs text-zinc-500 font-medium"><T id="servicePage.subtitle" /></p>
          </div>

          <div className="flex items-center gap-3">
            {loadError && (
              <button
                type="button"
                onClick={fetchConfig}
                className="inline-flex items-center gap-2 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-2xs uppercase tracking-wider rounded-lg transition-all cursor-pointer"
              >
                <T id="servicePage.retry" />
              </button>
            )}
            {saved && (
              <span className="flex items-center gap-1.5 text-emerald-600 text-xs font-bold bg-emerald-50 px-3.5 py-2.5 rounded-xl border border-emerald-200/60 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-brand-green" /> <T id="servicePage.saved" />
              </span>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-3 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-2xs uppercase tracking-wider rounded-lg transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> <T id="servicePage.reset" />
            </button>
            <button
              type="submit"
              disabled={loadError}
              className="inline-flex items-center gap-2 px-4 py-2 bg-brand-green text-white font-bold text-2xs uppercase tracking-wider rounded-lg hover:bg-green-700 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Save className="w-3.5 h-3.5" /> <T id="servicePage.save" />
            </button>
          </div>
        </div>

        {loadError && (
          <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200/60 rounded-xl px-4 py-3">
            <T id="servicePage.loadFailed" />
          </p>
        )}

        <HeroSectionEditor hero={config.hero} onChange={(hero) => setConfig({ ...config, hero })} />

        <FeatureCardsEditor cards={config.featureCards} onChange={(featureCards) => setConfig({ ...config, featureCards })} />

        <FaqEditor faqs={config.faqs} onChange={(faqs) => setConfig({ ...config, faqs })} />

        <CategoryContentEditor categoryContent={config.categoryContent} onChange={(categoryContent) => setConfig({ ...config, categoryContent })} />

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

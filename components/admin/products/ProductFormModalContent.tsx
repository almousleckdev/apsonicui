import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { SectionImageUpload } from './SectionImageUpload';
import { ColorVariantEditor } from './ColorVariantEditor';
import { SpecBannerEditor } from './SpecBannerEditor';
import { PerformanceCardEditor } from './PerformanceCardEditor';
import { TechSpecEditor } from './TechSpecEditor';
import { CategoryItem } from '@/services/category';
import { CreateProductPayload } from '@/services/product';
import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import { LanguageTabs, suffixOf, type AdminLang } from '@/components/admin/shared/LanguageTabs';
import { EmbeddedSectionsEditor } from '@/components/page-builder/editor/EmbeddedSectionsEditor';

interface ProductFormContentProps {
  formData: CreateProductPayload;
  setFormData: React.Dispatch<React.SetStateAction<CreateProductPayload>>;
  categories: CategoryItem[];
  isEditing: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
  /** Lets the page that owns the Preview modal show the same language tab the admin is currently editing. */
  onLangChange?: (lang: AdminLang) => void;
}

const slugify = (text: string) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-');
};

export const ProductFormContent: React.FC<ProductFormContentProps> = ({
  formData,
  setFormData,
  categories,
  isEditing,
  onSubmit,
  onLangChange,
}) => {
  const { t } = useAdminText();
  const [activeTab, setActiveTab] = useState<'basic' | 'hero' | 'colors' | 'banners' | 'aesthetic' | 'specs' | 'blocks'>('basic');
  const [lang, setLang] = useState<AdminLang>('en');
  // Unlike most editors in this app, the Product entity's English field has no "En" suffix
  // (modelName, not modelNameEn) — only French/Chinese get one (modelNameFr/modelNameZh).
  const suffix = lang === 'en' ? '' : suffixOf(lang);
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);

  const handleModelNameChange = (val: string) => {
    setFormData((prev) => {
      const key = `modelName${suffix}` as keyof CreateProductPayload;
      const updated = { ...prev, [key]: val };
      if (lang === 'en' && !isSlugManuallyEdited && !isEditing) {
        updated.slug = slugify(val);
      }
      return updated;
    });
  };

  return (
    <form id="product-form" onSubmit={onSubmit} className="space-y-6 text-xs font-medium font-sans">
      {/* Form Tabs */}
      <div className="flex items-center justify-between border-b border-zinc-200 pb-3 gap-2">
      <div className="flex gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('basic')}
          className={`px-3 py-1.5 rounded-lg text-2xs font-bold transition-all cursor-pointer whitespace-nowrap ${activeTab === 'basic' ? 'bg-brand-green text-white shadow-sm' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}
        >
          <T id="products.form.tabs.basic" />
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('hero')}
          className={`px-3 py-1.5 rounded-lg text-2xs font-bold transition-all cursor-pointer whitespace-nowrap ${activeTab === 'hero' ? 'bg-brand-green text-white shadow-sm' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}
        >
          <T id="products.form.tabs.hero" />
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('colors')}
          className={`px-3 py-1.5 rounded-lg text-2xs font-bold transition-all cursor-pointer whitespace-nowrap ${activeTab === 'colors' ? 'bg-brand-green text-white shadow-sm' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}
        >
          <T id="products.form.tabs.colors" />
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('banners')}
          className={`px-3 py-1.5 rounded-lg text-2xs font-bold transition-all cursor-pointer whitespace-nowrap ${activeTab === 'banners' ? 'bg-brand-green text-white shadow-sm' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}
        >
          <T id="products.form.tabs.banners" />
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('aesthetic')}
          className={`px-3 py-1.5 rounded-lg text-2xs font-bold transition-all cursor-pointer whitespace-nowrap ${activeTab === 'aesthetic' ? 'bg-brand-green text-white shadow-sm' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}
        >
          <T id="products.form.tabs.aesthetic" />
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('specs')}
          className={`px-3 py-1.5 rounded-lg text-2xs font-bold transition-all cursor-pointer whitespace-nowrap ${activeTab === 'specs' ? 'bg-brand-green text-white shadow-sm' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}
        >
          <T id="products.form.tabs.specs" />
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('blocks')}
          className={`px-3 py-1.5 rounded-lg text-2xs font-bold transition-all cursor-pointer whitespace-nowrap ${activeTab === 'blocks' ? 'bg-brand-green text-white shadow-sm' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}
        >
          <T id="products.form.tabs.blocks" />
        </button>
      </div>
        <LanguageTabs
          value={lang}
          onChange={(l) => {
            setLang(l);
            onLangChange?.(l);
          }}
        />
      </div>

      {/* Tab 1: Basic Info */}
      {activeTab === 'basic' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-zinc-700 font-bold mb-1"><T id="products.form.modelName" /></label>
              <input
                type="text"
                required={lang === 'en'}
                value={(formData[`modelName${suffix}` as keyof CreateProductPayload] as string | undefined) || ''}
                onChange={(e) => handleModelNameChange(e.target.value)}
                placeholder={t('products.form.modelPlaceholder')}
                className="w-full px-3 py-2 border border-zinc-200 rounded-xl bg-zinc-50 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-zinc-700 font-bold mb-1"><T id="products.form.slug" /></label>
              <input
                type="text"
                value={formData.slug || ''}
                onChange={(e) => {
                  setIsSlugManuallyEdited(true);
                  setFormData((prev) => ({ ...prev, slug: e.target.value }));
                }}
                placeholder={t('products.form.slugPlaceholder')}
                className="w-full px-3 py-2 border border-zinc-200 rounded-xl bg-zinc-50 focus:bg-white focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-zinc-700 font-bold mb-1"><T id="products.form.category" /></label>
              <select
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-zinc-200 rounded-xl bg-zinc-50 focus:bg-white focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameEn || c.name} ({c.brand})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-zinc-700 font-bold mb-1"><T id="products.form.brand" /></label>
              <select
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-200 rounded-xl bg-zinc-50 focus:bg-white focus:outline-none"
              >
                <option value="apsonic">APSONIC</option>
                <option value="apsonic-pro">APSONIC PRO</option>
              </select>
            </div>
            <div>
              <label className="block text-zinc-700 font-bold mb-1"><T id="products.form.displacement" /></label>
              <input
                type="number"
                value={formData.displacement || ''}
                onChange={(e) => setFormData({ ...formData, displacement: Number(e.target.value) })}
                placeholder="110"
                className="w-full px-3 py-2 border border-zinc-200 rounded-xl bg-zinc-50 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <SectionImageUpload
            label={<T id="products.form.cover" />}
            description={<T id="products.form.coverHint" />}
            value={formData.coverImageUrl}
            cutOut
            trimTransparent
            onChange={(url) => setFormData({ ...formData, coverImageUrl: url })}
          />

          <div className="flex items-center gap-6 pt-2">
            <label className="flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={formData.featured}
                onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                className="rounded border-zinc-300 text-brand-green"
              />
              <T id="products.form.featured" />
            </label>
            <label className="flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={formData.active}
                onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                className="rounded border-zinc-300 text-brand-green"
              />
              <T id="products.form.activeInCatalogue" />
            </label>
          </div>
        </div>
      )}

      {/* Tab 2: Hero & Key Features — just the two full-width header pictures */}
      {activeTab === 'hero' && (
        <div className="space-y-4">
          <SectionImageUpload
            label={<T id="products.form.hero" />}
            description={<T id="products.form.heroHint" />}
            value={formData.heroImageUrl}
            onChange={(url) => setFormData({ ...formData, heroImageUrl: url })}
          />

          <SectionImageUpload
            label={<T id="products.form.performance" />}
            description={<T id="products.form.performanceHint" />}
            value={formData.performanceImageUrl}
            onChange={(url) => setFormData({ ...formData, performanceImageUrl: url })}
          />

          <p className="text-2xs text-zinc-500 bg-zinc-50 border border-zinc-200/80 rounded-xl px-3 py-2">
            <T id="products.form.performanceTextHint" />
          </p>

          <div>
            <label className="block text-zinc-700 font-bold mb-1"><T id="products.form.performanceTitle" /></label>
            <input
              type="text"
              value={(formData[`performanceTitle${suffix}` as keyof CreateProductPayload] as string | undefined) || ''}
              onChange={(e) => setFormData({ ...formData, [`performanceTitle${suffix}`]: e.target.value })}
              placeholder={t('products.form.performanceTitlePlaceholder')}
              className="w-full px-3 py-2 border border-zinc-200 rounded-xl bg-zinc-50 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-zinc-700 font-bold mb-1"><T id="products.form.performanceSubtitle" /></label>
            <input
              type="text"
              value={(formData[`performanceSubtitle${suffix}` as keyof CreateProductPayload] as string | undefined) || ''}
              onChange={(e) => setFormData({ ...formData, [`performanceSubtitle${suffix}`]: e.target.value })}
              placeholder={t('products.form.performanceSubtitlePlaceholder')}
              className="w-full px-3 py-2 border border-zinc-200 rounded-xl bg-zinc-50 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="border-t border-zinc-200/80 pt-4">
            <PerformanceCardEditor
              cards={formData.performanceCards ?? []}
              onChange={(performanceCards) => setFormData({ ...formData, performanceCards })}
              lang={lang}
            />
          </div>
        </div>
      )}

      {/* Tab 3: Color Variant Slider — the heading/description shown above the carousel, plus the variants themselves */}
      {activeTab === 'colors' && (
        <div className="space-y-4">
          <p className="text-2xs text-zinc-500 bg-zinc-50 border border-zinc-200/80 rounded-xl px-3 py-2">
            <T id="products.form.sliderHint" />
          </p>

          <div>
            <label className="block text-zinc-700 font-bold mb-1"><T id="products.form.storyTitle" /></label>
            <input
              type="text"
              value={(formData[`storyTitle${suffix}` as keyof CreateProductPayload] as string | undefined) || ''}
              onChange={(e) => setFormData({ ...formData, [`storyTitle${suffix}`]: e.target.value })}
              placeholder={t('products.form.storyTitlePlaceholder')}
              className="w-full px-3 py-2 border border-zinc-200 rounded-xl bg-zinc-50 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-zinc-700 font-bold mb-1"><T id="products.form.storyDescription" /></label>
            <textarea
              value={(formData[`storyDescription${suffix}` as keyof CreateProductPayload] as string | undefined) || ''}
              onChange={(e) => setFormData({ ...formData, [`storyDescription${suffix}`]: e.target.value })}
              placeholder={t('products.form.storyDescriptionPlaceholder')}
              rows={3}
              className="w-full px-3 py-2 border border-zinc-200 rounded-xl bg-zinc-50 focus:bg-white focus:outline-none"
            />
          </div>

          <SectionImageUpload
            label={<T id="products.form.storyBackground" />}
            description={<T id="products.form.storyBackgroundHint" />}
            value={formData.storyBackgroundImage}
            onChange={(url) => setFormData({ ...formData, storyBackgroundImage: url })}
          />

          <div className="border-t border-zinc-200/80 pt-4">
            <ColorVariantEditor
              colors={formData.colors || []}
              onChange={(colors) => setFormData({ ...formData, colors })}
            />
          </div>
        </div>
      )}

      {/* Tab 4: Spec Banners — the full-width Frame/Rear carrier/Engine style slides */}
      {activeTab === 'banners' && (
        <SpecBannerEditor
          banners={formData.specBanners || []}
          lang={lang}
          onChange={(banners) => setFormData({ ...formData, specBanners: banners })}
        />
      )}

      {/* Tab 5: Aesthetic Design — its own section, two photos side by side, independent of Technical Specs */}
      {activeTab === 'aesthetic' && (
        <div className="space-y-4">
          <p className="text-2xs text-zinc-500 bg-zinc-50 border border-zinc-200/80 rounded-xl px-3 py-2">
            <T id="products.form.aestheticHint" />
          </p>

          <div>
            <label className="block text-zinc-700 font-bold mb-1"><T id="products.form.aestheticTitle" /></label>
            <input
              type="text"
              value={(formData[`aestheticTitle${suffix}` as keyof CreateProductPayload] as string | undefined) || ''}
              onChange={(e) => setFormData({ ...formData, [`aestheticTitle${suffix}`]: e.target.value })}
              className="w-full px-3 py-2 border border-zinc-200 rounded-xl bg-zinc-50 focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-zinc-700 font-bold mb-1"><T id="products.form.aestheticSubtitle" /></label>
            <input
              type="text"
              value={(formData[`aestheticSubtitle${suffix}` as keyof CreateProductPayload] as string | undefined) || ''}
              onChange={(e) => setFormData({ ...formData, [`aestheticSubtitle${suffix}`]: e.target.value })}
              className="w-full px-3 py-2 border border-zinc-200 rounded-xl bg-zinc-50 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <div>
                <label className="block text-zinc-700 font-bold"><T id="products.form.aestheticImages" /></label>
                <p className="text-2xs text-zinc-500"><T id="products.form.aestheticImagesHint" /></p>
              </div>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, aestheticImages: [...(formData.aestheticImages || []), ''] })}
                className="px-3.5 py-1.5 bg-emerald-50 text-brand-green border border-brand-green/30 hover:bg-emerald-100 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> <T id="products.form.aestheticImageAdd" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
              {(formData.aestheticImages || []).map((url, i) => (
                <div key={i} className="relative">
                  <SectionImageUpload
                    label={`#${i + 1}`}
                    value={url}
                    onChange={(newUrl) => {
                      const updated = [...(formData.aestheticImages || [])];
                      updated[i] = newUrl;
                      setFormData({ ...formData, aestheticImages: updated });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, aestheticImages: (formData.aestheticImages || []).filter((_, idx) => idx !== i) })}
                    aria-label={t('products.form.aestheticImageRemove')}
                    title={t('products.form.aestheticImageRemove')}
                    className="absolute top-0 right-0 text-red-500 hover:text-red-700 p-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <SectionImageUpload
            label={<T id="products.form.aestheticBackground" />}
            description={<T id="products.form.aestheticBackgroundHint" />}
            value={formData.aestheticBgImage || ''}
            onChange={(url) => setFormData({ ...formData, aestheticBgImage: url })}
          />
        </div>
      )}

      {/* Tab 6: Technical Specs — the numbered specs table, independent of Aesthetic Design */}
      {activeTab === 'specs' && (
        <TechSpecEditor
          specs={formData.specs || []}
          onChange={(specs) => setFormData({ ...formData, specs })}
        />
      )}

      {/* Tab 7: Additional sections, from the same library as /admin/pages */}
      {activeTab === 'blocks' && (
        <EmbeddedSectionsEditor
          sections={formData.customSections ?? []}
          onChange={(customSections) => setFormData({ ...formData, customSections })}
        />
      )}
    </form>
  );
};
export const ProductFormModalContent = ProductFormContent;

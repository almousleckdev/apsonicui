import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ProductPerformanceCardPayload } from '@/services/product';
import { SectionImageUpload } from './SectionImageUpload';
import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import { suffixOf, type AdminLang } from '@/components/admin/shared/LanguageTabs';

interface PerformanceCardEditorProps {
  cards: ProductPerformanceCardPayload[];
  onChange: (cards: ProductPerformanceCardPayload[]) => void;
  /** The whole product form shares one language toggle; this editor just reads it. */
  lang: AdminLang;
}

/** A repeatable grid of feature cards (image + label + big stat + note) for the Key Features section. */
export const PerformanceCardEditor: React.FC<PerformanceCardEditorProps> = ({ cards, onChange, lang }) => {
  const suffix = lang === 'en' ? '' : suffixOf(lang);
  const { t } = useAdminText();

  const addCard = () => {
    onChange([...cards, { imageUrl: '', label: '', highlight: '', note: '', displayOrder: cards.length + 1 }]);
  };

  const removeCard = (idx: number) => {
    onChange(cards.filter((_, i) => i !== idx));
  };

  const updateCard = <K extends keyof ProductPerformanceCardPayload>(idx: number, field: K, val: ProductPerformanceCardPayload[K]) => {
    const updated = [...cards];
    updated[idx] = { ...updated[idx], [field]: val };
    onChange(updated);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <label className="block text-zinc-900 font-bold text-xs"><T id="products.performanceCard.title" /></label>
          <p className="text-2xs text-zinc-500"><T id="products.performanceCard.hint" /></p>
        </div>
        <button
          type="button"
          onClick={addCard}
          className="px-3.5 py-1.5 bg-emerald-50 text-brand-green border border-brand-green/30 hover:bg-emerald-100 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" /> <T id="products.performanceCard.add" />
        </button>
      </div>

      {cards.length === 0 && <p className="text-2xs text-zinc-400"><T id="products.performanceCard.empty" /></p>}

      {cards.map((c, i) => (
        <div key={i} className="border border-zinc-200/80 rounded-2xl p-4 bg-zinc-50/50 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-2xs font-extrabold uppercase tracking-widest text-zinc-400">
              {i === 0 ? <T id="products.performanceCard.first" /> : `#${i + 1}`}
            </span>
            <button type="button" onClick={() => removeCard(i)} aria-label={t('products.performanceCard.remove')} title={t('products.performanceCard.remove')} className="text-red-500 hover:text-red-700 p-1.5 cursor-pointer shrink-0">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={(c[`label${suffix}` as keyof ProductPerformanceCardPayload] as string | undefined) || ''}
              onChange={(e) => updateCard(i, `label${suffix}` as keyof ProductPerformanceCardPayload, e.target.value as ProductPerformanceCardPayload[keyof ProductPerformanceCardPayload])}
              placeholder={t('products.performanceCard.label')}
              className="px-3 py-1.5 border border-zinc-200 rounded-xl bg-white text-xs font-bold"
            />
            <input
              type="text"
              value={(c[`highlight${suffix}` as keyof ProductPerformanceCardPayload] as string | undefined) || ''}
              onChange={(e) => updateCard(i, `highlight${suffix}` as keyof ProductPerformanceCardPayload, e.target.value as ProductPerformanceCardPayload[keyof ProductPerformanceCardPayload])}
              placeholder={t('products.performanceCard.highlight')}
              className="px-3 py-1.5 border border-zinc-200 rounded-xl bg-white text-xs font-bold"
            />
          </div>
          <input
            type="text"
            value={(c[`note${suffix}` as keyof ProductPerformanceCardPayload] as string | undefined) || ''}
            onChange={(e) => updateCard(i, `note${suffix}` as keyof ProductPerformanceCardPayload, e.target.value as ProductPerformanceCardPayload[keyof ProductPerformanceCardPayload])}
            placeholder={t('products.performanceCard.note')}
            className="w-full px-3 py-1.5 border border-zinc-200 rounded-xl bg-white text-xs"
          />

          <SectionImageUpload
            label={<T id="products.performanceCard.picture" />}
            description={<T id="products.performanceCard.pictureHint" />}
            value={c.imageUrl}
            onChange={(url) => updateCard(i, 'imageUrl', url)}
          />
        </div>
      ))}
    </div>
  );
};

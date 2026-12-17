'use client';

import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, AlertTriangle } from 'lucide-react';
import { CollapsibleCard } from '@/components/admin/shared/CollapsibleCard';
import { LanguageTabs, suffixOf, type AdminLang } from '@/components/admin/shared/LanguageTabs';
import { addCard, createEmptyCard, duplicateCategoryIds, moveCard } from '@/lib/service-page/feature-cards';
import { ServiceFeatureCard } from '@/lib/types/service-page';
import { categoryService, type CategoryItem } from '@/services/category';
import { DEFAULT_PRODUCT_MENU_GROUPS, groupLabel } from '@/lib/product-menu/groups';
import type { AdminKey } from '@/lib/i18n/admin/catalog';

interface FeatureCardsEditorProps {
  cards: ServiceFeatureCard[];
  onChange: (cards: ServiceFeatureCard[]) => void;
  /** Delete needs confirmation and, for an already-saved card, an immediate backend call — the parent owns that flow. */
  onRequestRemove: (card: ServiceFeatureCard) => void;
}

const TEXT_FIELDS = [
  { key: 'description', label: 'servicePage.cards.descriptionEn' },
  { key: 'ctaText', label: 'servicePage.cards.ctaTextEn' },
] as const;

const LABEL_BY_LANG: Record<'description' | 'ctaText', Record<AdminLang, AdminKey>> = {
  description: { en: 'servicePage.cards.descriptionEn', fr: 'servicePage.cards.descriptionFr', zh: 'servicePage.cards.descriptionZh' },
  ctaText: { en: 'servicePage.cards.ctaTextEn', fr: 'servicePage.cards.ctaTextFr', zh: 'servicePage.cards.ctaTextZh' },
};

const INPUT = 'w-full px-3 py-2 border border-zinc-200 rounded-xl bg-white text-xs';
const SERVICE_PARENT_TYPES = new Set(['two-wheeler', 'three-wheeler']);

function categoryNameFor(category: CategoryItem, lang: AdminLang): string {
  const byLang = { en: category.nameEn, fr: category.nameFr, zh: category.nameZh } as const;
  return byLang[lang] || category.nameEn || category.name || category.slug;
}

export const FeatureCardsEditor: React.FC<FeatureCardsEditorProps> = ({ cards, onChange, onRequestRemove }) => {
  const { t } = useAdminText();
  const [lang, setLang] = useState<AdminLang>('en');
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const suffix = suffixOf(lang);

  useEffect(() => {
    categoryService
      .getAdminCategories()
      .then((all) => setCategories(all.filter((c) => SERVICE_PARENT_TYPES.has(c.parentType ?? ''))))
      .catch(() => setLoadFailed(true))
      .finally(() => setLoading(false));
  }, []);

  const byId = new Map(categories.map((c) => [c.id, c]));
  const duplicates = duplicateCategoryIds(cards);

  const updateCard = <K extends keyof ServiceFeatureCard>(id: string, field: K, value: ServiceFeatureCard[K]) =>
    onChange(cards.map((c) => (c.id === id ? { ...c, [field]: value } : c)));

  const firstUnusedCategoryId = () => {
    const used = new Set(cards.map((c) => c.categoryId));
    const active = categories.filter((c) => c.active);
    const unused = active.find((c) => !used.has(c.id));
    return (unused ?? active[0])?.id ?? 0;
  };

  return (
    <CollapsibleCard title={<T id="servicePage.cards.title" />} summary={t('servicePage.cards.card', { number: cards.length })} actions={<LanguageTabs value={lang} onChange={setLang} />}>
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={() => onChange(addCard(cards, createEmptyCard(firstUnusedCategoryId())))}
          disabled={categories.length === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-2xs uppercase tracking-wider rounded-lg transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Plus className="w-3.5 h-3.5" /> <T id="servicePage.cards.add" />
        </button>
      </div>
      {loadFailed && (
        <p className="mb-3 flex items-center gap-1.5 text-2xs font-bold text-red-700 bg-red-50 border border-red-200/60 rounded-lg px-3 py-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <T id="servicePage.cards.categoriesLoadFailed" />
        </p>
      )}
      <ul className="space-y-4">
        {cards.map((card, index) => {
          const category = byId.get(card.categoryId);
          const categoryInvalid = !loading && (!category || !category.active);
          const categoryDuplicate = duplicates.has(card.categoryId);
          return (
            <li key={card.id} className="rounded-2xl border border-zinc-200/80 bg-zinc-50/50 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="block text-2xs font-extrabold uppercase tracking-widest text-zinc-400">
                  <T id="servicePage.cards.card" values={{ number: index + 1 }} />
                </span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => onChange(moveCard(cards, card.id, 'up'))} disabled={index === 0} aria-label={t('servicePage.cards.moveUp')} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => onChange(moveCard(cards, card.id, 'down'))} disabled={index === cards.length - 1} aria-label={t('servicePage.cards.moveDown')} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => onRequestRemove(card)} aria-label={t('servicePage.cards.remove', { number: index + 1 })} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700 cursor-pointer">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="text-2xs font-bold text-zinc-600">
                  <T id="servicePage.cards.category" />
                  <select
                    value={category ? card.categoryId : ''}
                    onChange={(e) => updateCard(card.id, 'categoryId', Number(e.target.value))}
                    className={INPUT}
                  >
                    {!category && <option value="" disabled>{`#${card.categoryId}`}</option>}
                    {Array.from(SERVICE_PARENT_TYPES).map((parentType) => {
                      const group = categories.filter((c) => c.parentType === parentType);
                      if (group.length === 0) return null;
                      return (
                        <optgroup
                          key={parentType}
                          label={groupLabel(DEFAULT_PRODUCT_MENU_GROUPS.find((g) => g.id === parentType) ?? { id: parentType, labelEn: parentType, labelFr: parentType, labelZh: parentType, image: '' }, lang)}
                        >
                          {group.map((c) => (
                            <option key={c.id} value={c.id} disabled={!c.active && c.id !== card.categoryId}>
                              {categoryNameFor(c, lang)}{!c.active ? ' (inactive)' : ''}
                            </option>
                          ))}
                        </optgroup>
                      );
                    })}
                  </select>
                </label>
                {TEXT_FIELDS.map((f) => {
                  const key = `${f.key}${suffix}` as keyof ServiceFeatureCard;
                  const value = (card[key] as string | undefined) || '';
                  const onInput = (text: string) => updateCard(card.id, key, text as ServiceFeatureCard[typeof key]);
                  return (
                    <label key={f.key} className="text-2xs font-bold text-zinc-600">
                      <T id={LABEL_BY_LANG[f.key][lang]} />
                      {f.key === 'description' ? (
                        <textarea value={value} onChange={(e) => onInput(e.target.value)} className={INPUT} rows={3} />
                      ) : (
                        <input type="text" value={value} onChange={(e) => onInput(e.target.value)} className={INPUT} />
                      )}
                    </label>
                  );
                })}
              </div>

              {(categoryInvalid || categoryDuplicate) && (
                <p className="mt-3 flex items-center gap-1.5 text-2xs font-bold text-amber-700 bg-amber-50 border border-amber-200/60 rounded-lg px-3 py-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <T id={categoryInvalid ? 'servicePage.cards.categoryMissing' : 'servicePage.cards.categoryDuplicate'} />
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </CollapsibleCard>
  );
};

'use client';

import { CopyFromLanguage } from '@/components/admin/shared/CopyFromLanguage';
import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import React, { useState } from 'react';
import { CollapsibleCard } from '@/components/admin/shared/CollapsibleCard';
import { CompactMediaField } from '@/components/admin/shared/CompactMediaField';
import { LanguageTabs, suffixOf, type AdminLang } from '@/components/admin/shared/LanguageTabs';
import { ServiceFeatureCard } from '@/lib/types/service-page';
import type { AdminKey } from '@/lib/i18n/admin/catalog';

interface FeatureCardsEditorProps {
  cards: ServiceFeatureCard[];
  onChange: (cards: ServiceFeatureCard[]) => void;
}

const TEXT_FIELDS = [
  { key: 'title', label: 'servicePage.cards.titleEn' },
  { key: 'description', label: 'servicePage.cards.descriptionEn' },
  { key: 'ctaText', label: 'servicePage.cards.ctaTextEn' },
] as const;

const LABEL_BY_LANG: Record<'title' | 'description' | 'ctaText', Record<AdminLang, AdminKey>> = {
  title: { en: 'servicePage.cards.titleEn', fr: 'servicePage.cards.titleFr', zh: 'servicePage.cards.titleZh' },
  description: { en: 'servicePage.cards.descriptionEn', fr: 'servicePage.cards.descriptionFr', zh: 'servicePage.cards.descriptionZh' },
  ctaText: { en: 'servicePage.cards.ctaTextEn', fr: 'servicePage.cards.ctaTextFr', zh: 'servicePage.cards.ctaTextZh' },
};

const INPUT = 'w-full px-3 py-2 border border-zinc-200 rounded-xl bg-white text-xs';

export const FeatureCardsEditor: React.FC<FeatureCardsEditorProps> = ({ cards, onChange }) => {
  const { t } = useAdminText();
  const [lang, setLang] = useState<AdminLang>('en');
  const suffix = suffixOf(lang);

  const updateCard = <K extends keyof ServiceFeatureCard>(id: string, field: K, value: ServiceFeatureCard[K]) =>
    onChange(cards.map((c) => (c.id === id ? { ...c, [field]: value } : c)));

  return (
    <CollapsibleCard title={<T id="servicePage.cards.title" />} summary={t('servicePage.cards.card', { number: cards.length })} actions={<LanguageTabs value={lang} onChange={setLang} />}>
      <ul className="space-y-4">
        {cards.map((card, index) => (
          <li key={card.id} className="rounded-2xl border border-zinc-200/80 bg-zinc-50/50 p-4">
            <span className="mb-2 block text-2xs font-extrabold uppercase tracking-widest text-zinc-400">
              <T id="servicePage.cards.card" values={{ number: index + 1 }} />
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                    <CopyFromLanguage
                      current={lang}
                      values={{ en: card[`${f.key}En` as keyof ServiceFeatureCard] as string | undefined, fr: card[`${f.key}Fr` as keyof ServiceFeatureCard] as string | undefined, zh: card[`${f.key}Zh` as keyof ServiceFeatureCard] as string | undefined }}
                      onCopy={onInput}
                    />
                  </label>
                );
              })}
              <label className="text-2xs font-bold text-zinc-600">
                <T id="servicePage.cards.href" />
                <input type="text" value={card.href} onChange={(e) => updateCard(card.id, 'href', e.target.value)} className={INPUT} />
              </label>
            </div>
            <div className="mt-3">
              <CompactMediaField label={t('servicePage.cards.image')} value={card.image} onChange={(url) => updateCard(card.id, 'image', url)} />
            </div>
          </li>
        ))}
      </ul>
    </CollapsibleCard>
  );
};

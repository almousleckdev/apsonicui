'use client';

import { CopyFromLanguage } from '@/components/admin/shared/CopyFromLanguage';
import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import React, { useState } from 'react';
import { CollapsibleCard } from '@/components/admin/shared/CollapsibleCard';
import { CompactMediaField } from '@/components/admin/shared/CompactMediaField';
import { LanguageTabs, suffixOf, type AdminLang } from '@/components/admin/shared/LanguageTabs';
import { ServiceHeroConfig } from '@/lib/types/service-page';
import type { AdminKey } from '@/lib/i18n/admin/catalog';

interface HeroSectionEditorProps {
  hero: ServiceHeroConfig;
  onChange: (hero: ServiceHeroConfig) => void;
}

const FIELDS = [
  { key: 'title', label: 'servicePage.hero.titleEn' },
  { key: 'subtitle', label: 'servicePage.hero.subtitleEn' },
  { key: 'highlight', label: 'servicePage.hero.highlightEn' },
] as const;

const LABEL_BY_LANG: Record<'title' | 'subtitle' | 'highlight', Record<AdminLang, AdminKey>> = {
  title: { en: 'servicePage.hero.titleEn', fr: 'servicePage.hero.titleFr', zh: 'servicePage.hero.titleZh' },
  subtitle: { en: 'servicePage.hero.subtitleEn', fr: 'servicePage.hero.subtitleFr', zh: 'servicePage.hero.subtitleZh' },
  highlight: { en: 'servicePage.hero.highlightEn', fr: 'servicePage.hero.highlightFr', zh: 'servicePage.hero.highlightZh' },
};

const INPUT = 'w-full px-3 py-2 border border-zinc-200 rounded-xl bg-zinc-50 focus:bg-white text-xs font-semibold';

export const HeroSectionEditor: React.FC<HeroSectionEditorProps> = ({ hero, onChange }) => {
  const { t } = useAdminText();
  const [lang, setLang] = useState<AdminLang>('en');
  const suffix = suffixOf(lang);

  return (
    <CollapsibleCard title={<T id="servicePage.hero.title" />} summary={hero.titleEn} actions={<LanguageTabs value={lang} onChange={setLang} />}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {FIELDS.map((f) => {
          const key = `${f.key}${suffix}` as keyof ServiceHeroConfig;
          return (
            <label key={f.key} className="text-2xs font-bold text-zinc-600">
              <T id={LABEL_BY_LANG[f.key][lang]} />
              <input
                type="text"
                value={(hero[key] as string | undefined) || ''}
                onChange={(e) => onChange({ ...hero, [key]: e.target.value })}
                className={INPUT}
              />
              <CopyFromLanguage
                current={lang}
                values={{ en: hero[`${f.key}En` as keyof ServiceHeroConfig] as string | undefined, fr: hero[`${f.key}Fr` as keyof ServiceHeroConfig] as string | undefined, zh: hero[`${f.key}Zh` as keyof ServiceHeroConfig] as string | undefined }}
                onCopy={(text) => onChange({ ...hero, [key]: text })}
              />
            </label>
          );
        })}
      </div>

      <div className="mt-4 border-t border-zinc-50 pt-3">
        <CompactMediaField label={t('servicePage.hero.backgroundImage')} value={hero.backgroundImage} onChange={(url) => onChange({ ...hero, backgroundImage: url })} />
      </div>
    </CollapsibleCard>
  );
};

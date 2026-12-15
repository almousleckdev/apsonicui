'use client';

import { CopyFromLanguage } from '@/components/admin/shared/CopyFromLanguage';
import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CompactMediaField } from '@/components/admin/shared/CompactMediaField';
import { LanguageTabs, suffixOf, type AdminLang } from '@/components/admin/shared/LanguageTabs';
import { addManual, removeManual } from '@/lib/service-page/category-content';
import type { ServiceCategoryContent, ServiceManualItem } from '@/lib/types/service-page';
import type { AdminKey } from '@/lib/i18n/admin/catalog';

interface ManualListEditorProps {
  manuals: ServiceManualItem[];
  onChange: (manuals: ServiceManualItem[]) => void;
}

const LABEL_BY_LANG: Record<'title' | 'description', Record<AdminLang, AdminKey>> = {
  title: { en: 'servicePage.manuals.titleEn', fr: 'servicePage.manuals.titleFr', zh: 'servicePage.manuals.titleZh' },
  description: { en: 'servicePage.manuals.descriptionEn', fr: 'servicePage.manuals.descriptionFr', zh: 'servicePage.manuals.descriptionZh' },
};

const INPUT = 'w-full px-3 py-2 border border-zinc-200 rounded-xl bg-white text-xs';

export const ManualListEditor: React.FC<ManualListEditorProps> = ({ manuals, onChange }) => {
  const { t } = useAdminText();
  const [lang, setLang] = useState<AdminLang>('en');
  const suffix = suffixOf(lang);

  const asContent = (list: ServiceManualItem[]): ServiceCategoryContent => ({ manuals: list, videos: [] });

  const updateManual = <K extends keyof ServiceManualItem>(id: string, field: K, value: ServiceManualItem[K]) =>
    onChange(manuals.map((m) => (m.id === id ? { ...m, [field]: value } : m)));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-2xs font-extrabold uppercase tracking-widest text-zinc-400"><T id="servicePage.manuals.title" /></span>
        <div className="flex items-center gap-2">
          <LanguageTabs value={lang} onChange={setLang} />
          <button type="button" onClick={() => onChange(addManual(asContent(manuals)).manuals)} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-brand-green text-white font-bold text-2xs rounded-lg hover:bg-green-700 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> <T id="servicePage.manuals.add" />
          </button>
        </div>
      </div>

      {manuals.length === 0 ? (
        <p className="text-2xs text-zinc-400"><T id="servicePage.manuals.empty" /></p>
      ) : (
        <ul className="space-y-3">
          {manuals.map((manual, index) => {
            const titleKey = `title${suffix}` as keyof ServiceManualItem;
            const descriptionKey = `description${suffix}` as keyof ServiceManualItem;
            return (
              <li key={manual.id} className="rounded-xl border border-zinc-200/80 bg-white p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-2xs font-bold text-zinc-500"><T id="servicePage.manuals.item" values={{ number: index + 1 }} /></span>
                  <button type="button" onClick={() => onChange(removeManual(asContent(manuals), manual.id).manuals)} aria-label={t('servicePage.manuals.remove', { number: index + 1 })} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 cursor-pointer">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <label className="text-2xs font-bold text-zinc-600">
                    <T id={LABEL_BY_LANG.title[lang]} />
                    <input type="text" value={(manual[titleKey] as string | undefined) || ''} onChange={(e) => updateManual(manual.id, titleKey, e.target.value)} className={INPUT} />
                    <CopyFromLanguage current={lang} values={{ en: manual.titleEn, fr: manual.titleFr, zh: manual.titleZh }} onCopy={(text) => updateManual(manual.id, titleKey, text)} />
                  </label>
                  <label className="text-2xs font-bold text-zinc-600">
                    <T id={LABEL_BY_LANG.description[lang]} />
                    <input type="text" value={(manual[descriptionKey] as string | undefined) || ''} onChange={(e) => updateManual(manual.id, descriptionKey, e.target.value)} className={INPUT} />
                    <CopyFromLanguage current={lang} values={{ en: manual.descriptionEn, fr: manual.descriptionFr, zh: manual.descriptionZh }} onCopy={(text) => updateManual(manual.id, descriptionKey, text)} />
                  </label>
                  <label className="text-2xs font-bold text-zinc-600">
                    <T id="servicePage.manuals.size" />
                    <input type="text" value={manual.size || ''} onChange={(e) => updateManual(manual.id, 'size', e.target.value)} className={INPUT} />
                  </label>
                  <label className="text-2xs font-bold text-zinc-600">
                    <T id="servicePage.manuals.updated" />
                    <input type="text" value={manual.updated || ''} onChange={(e) => updateManual(manual.id, 'updated', e.target.value)} className={INPUT} />
                  </label>
                </div>
                <div className="mt-2">
                  <CompactMediaField label={t('servicePage.manuals.pdfUrl')} value={manual.pdfUrl} onChange={(url) => updateManual(manual.id, 'pdfUrl', url)} accept="application/pdf" />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

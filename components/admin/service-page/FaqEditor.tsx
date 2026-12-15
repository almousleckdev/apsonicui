'use client';

import { CopyFromLanguage } from '@/components/admin/shared/CopyFromLanguage';
import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { CollapsibleCard } from '@/components/admin/shared/CollapsibleCard';
import { LanguageTabs, suffixOf, type AdminLang } from '@/components/admin/shared/LanguageTabs';
import { addFaq, createEmptyFaq, moveFaq, removeFaq } from '@/lib/service-page/faq';
import { ServiceFaqItem } from '@/lib/types/service-page';
import type { AdminKey } from '@/lib/i18n/admin/catalog';

interface FaqEditorProps {
  faqs: ServiceFaqItem[];
  onChange: (faqs: ServiceFaqItem[]) => void;
}

const LABEL_BY_LANG: Record<'question' | 'answer', Record<AdminLang, AdminKey>> = {
  question: { en: 'servicePage.faq.questionEn', fr: 'servicePage.faq.questionFr', zh: 'servicePage.faq.questionZh' },
  answer: { en: 'servicePage.faq.answerEn', fr: 'servicePage.faq.answerFr', zh: 'servicePage.faq.answerZh' },
};

const INPUT = 'w-full px-3 py-2 border border-zinc-200 rounded-xl bg-white text-xs';

export const FaqEditor: React.FC<FaqEditorProps> = ({ faqs, onChange }) => {
  const { t } = useAdminText();
  const [lang, setLang] = useState<AdminLang>('en');
  const suffix = suffixOf(lang);

  const updateFaq = <K extends keyof ServiceFaqItem>(id: string, field: K, value: ServiceFaqItem[K]) =>
    onChange(faqs.map((f) => (f.id === id ? { ...f, [field]: value } : f)));

  return (
    <CollapsibleCard
      title={<T id="servicePage.faq.title" />}
      summary={t('servicePage.faq.item', { number: faqs.length })}
      actions={
        <div className="flex items-center gap-2">
          <LanguageTabs value={lang} onChange={setLang} />
          <button
            type="button"
            onClick={() => onChange(addFaq(faqs, createEmptyFaq()))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-green text-white font-bold text-2xs rounded-lg hover:bg-green-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> <T id="servicePage.faq.add" />
          </button>
        </div>
      }
    >
      <ul className="space-y-3">
        {faqs.map((faq, index) => {
          const questionKey = `question${suffix}` as keyof ServiceFaqItem;
          const answerKey = `answer${suffix}` as keyof ServiceFaqItem;
          return (
            <li key={faq.id} className="rounded-2xl border border-zinc-200/80 bg-zinc-50/50 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-2xs font-extrabold uppercase tracking-widest text-zinc-400">
                  <T id="servicePage.faq.item" values={{ number: index + 1 }} />
                </span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => onChange(moveFaq(faqs, faq.id, 'up'))} disabled={index === 0} aria-label={t('servicePage.faq.moveUp')} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => onChange(moveFaq(faqs, faq.id, 'down'))} disabled={index === faqs.length - 1} aria-label={t('servicePage.faq.moveDown')} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => onChange(removeFaq(faqs, faq.id))} aria-label={t('servicePage.faq.remove', { number: index + 1 })} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700 cursor-pointer">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <label className="block text-2xs font-bold text-zinc-600">
                  <T id={LABEL_BY_LANG.question[lang]} />
                  <input type="text" value={(faq[questionKey] as string | undefined) || ''} onChange={(e) => updateFaq(faq.id, questionKey, e.target.value)} className={INPUT} />
                  <CopyFromLanguage current={lang} values={{ en: faq.questionEn, fr: faq.questionFr, zh: faq.questionZh }} onCopy={(text) => updateFaq(faq.id, questionKey, text)} />
                </label>
                <label className="block text-2xs font-bold text-zinc-600">
                  <T id={LABEL_BY_LANG.answer[lang]} />
                  <textarea value={(faq[answerKey] as string | undefined) || ''} onChange={(e) => updateFaq(faq.id, answerKey, e.target.value)} className={INPUT} rows={3} />
                  <CopyFromLanguage current={lang} values={{ en: faq.answerEn, fr: faq.answerFr, zh: faq.answerZh }} onCopy={(text) => updateFaq(faq.id, answerKey, text)} />
                </label>
              </div>
            </li>
          );
        })}
      </ul>
    </CollapsibleCard>
  );
};

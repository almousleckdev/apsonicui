'use client';

import { CopyFromLanguage } from '@/components/admin/shared/CopyFromLanguage';
import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CompactMediaField } from '@/components/admin/shared/CompactMediaField';
import { LanguageTabs, suffixOf, type AdminLang } from '@/components/admin/shared/LanguageTabs';
import { addVideo, removeVideo } from '@/lib/service-page/category-content';
import type { ServiceCategoryContent, ServiceVideoItem } from '@/lib/types/service-page';
import type { AdminKey } from '@/lib/i18n/admin/catalog';

interface VideoListEditorProps {
  videos: ServiceVideoItem[];
  onChange: (videos: ServiceVideoItem[]) => void;
}

const LABEL_BY_LANG: Record<'title' | 'description', Record<AdminLang, AdminKey>> = {
  title: { en: 'servicePage.videos.titleEn', fr: 'servicePage.videos.titleFr', zh: 'servicePage.videos.titleZh' },
  description: { en: 'servicePage.videos.descriptionEn', fr: 'servicePage.videos.descriptionFr', zh: 'servicePage.videos.descriptionZh' },
};

const INPUT = 'w-full px-3 py-2 border border-zinc-200 rounded-xl bg-white text-xs';

export const VideoListEditor: React.FC<VideoListEditorProps> = ({ videos, onChange }) => {
  const { t } = useAdminText();
  const [lang, setLang] = useState<AdminLang>('en');
  const suffix = suffixOf(lang);

  const asContent = (list: ServiceVideoItem[]): ServiceCategoryContent => ({ manuals: [], videos: list });

  const updateVideo = <K extends keyof ServiceVideoItem>(id: string, field: K, value: ServiceVideoItem[K]) =>
    onChange(videos.map((v) => (v.id === id ? { ...v, [field]: value } : v)));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-2xs font-extrabold uppercase tracking-widest text-zinc-400"><T id="servicePage.videos.title" /></span>
        <div className="flex items-center gap-2">
          <LanguageTabs value={lang} onChange={setLang} />
          <button type="button" onClick={() => onChange(addVideo(asContent(videos)).videos)} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-brand-green text-white font-bold text-2xs rounded-lg hover:bg-green-700 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> <T id="servicePage.videos.add" />
          </button>
        </div>
      </div>

      {videos.length === 0 ? (
        <p className="text-2xs text-zinc-400"><T id="servicePage.videos.empty" /></p>
      ) : (
        <ul className="space-y-3">
          {videos.map((video, index) => {
            const titleKey = `title${suffix}` as keyof ServiceVideoItem;
            const descriptionKey = `description${suffix}` as keyof ServiceVideoItem;
            return (
              <li key={video.id} className="rounded-xl border border-zinc-200/80 bg-white p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-2xs font-bold text-zinc-500"><T id="servicePage.videos.item" values={{ number: index + 1 }} /></span>
                  <button type="button" onClick={() => onChange(removeVideo(asContent(videos), video.id).videos)} aria-label={t('servicePage.videos.remove', { number: index + 1 })} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 cursor-pointer">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <label className="text-2xs font-bold text-zinc-600">
                    <T id={LABEL_BY_LANG.title[lang]} />
                    <input type="text" value={(video[titleKey] as string | undefined) || ''} onChange={(e) => updateVideo(video.id, titleKey, e.target.value)} className={INPUT} />
                    <CopyFromLanguage current={lang} values={{ en: video.titleEn, fr: video.titleFr, zh: video.titleZh }} onCopy={(text) => updateVideo(video.id, titleKey, text)} />
                  </label>
                  <label className="text-2xs font-bold text-zinc-600">
                    <T id={LABEL_BY_LANG.description[lang]} />
                    <input type="text" value={(video[descriptionKey] as string | undefined) || ''} onChange={(e) => updateVideo(video.id, descriptionKey, e.target.value)} className={INPUT} />
                    <CopyFromLanguage current={lang} values={{ en: video.descriptionEn, fr: video.descriptionFr, zh: video.descriptionZh }} onCopy={(text) => updateVideo(video.id, descriptionKey, text)} />
                  </label>
                  <label className="text-2xs font-bold text-zinc-600">
                    <T id="servicePage.videos.youtubeId" />
                    <input type="text" value={video.youtubeId} onChange={(e) => updateVideo(video.id, 'youtubeId', e.target.value)} className={INPUT} />
                  </label>
                </div>
                <div className="mt-2">
                  <CompactMediaField label={t('servicePage.videos.thumbnail')} value={video.thumbnail} onChange={(url) => updateVideo(video.id, 'thumbnail', url)} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

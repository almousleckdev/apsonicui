'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Copy, Eye, EyeOff, ArrowUp, ArrowDown } from 'lucide-react';
import { T, TServer } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import { LanguageTabs, type AdminLang } from '@/components/admin/shared/LanguageTabs';
import { useSectionTypes } from '@/hooks/page-builder/useSectionTypes';
import { AddSectionPanel } from './AddSectionPanel';
import { PropertiesPanel } from './PropertiesPanel';
import { SectionIcon } from '../renderer/registry';
import { createSection, duplicateSection, insertSection, moveSection, newId, removeSection, setHidden } from '@/lib/page-builder/document';
import type { PageDocument, PageSection } from '@/lib/page-builder/types';

interface Props {
  sections: PageSection[];
  onChange: (sections: PageSection[]) => void;
}

/**
 * A lighter-weight version of the full page editor (no drag-and-drop canvas, no live preview) for adding a free-form
 * list of page-builder sections to another admin screen's own config. Reuses the same section library and field
 * editors as /admin/pages, so a section looks and edits the same wherever it appears.
 */
export function EmbeddedSectionsEditor({ sections, onChange }: Props) {
  const { t } = useAdminText();
  const { definitions, byType, styleFields } = useSectionTypes();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [locale, setLocale] = useState<AdminLang>('en');

  const doc: PageDocument = useMemo(() => ({ schemaVersion: 1, meta: {}, seo: { noIndex: false }, sections }), [sections]);
  const edit = (change: (d: PageDocument) => PageDocument) => onChange(change(doc).sections);

  const selectedIndex = sections.findIndex((s) => s.id === selectedId);
  const selected = selectedIndex >= 0 ? sections[selectedIndex] : null;

  const insertAt = (type: string, index: number) => {
    const definition = byType.get(type);
    if (!definition) return;
    const section = createSection(definition, undefined, styleFields);
    edit((d) => insertSection(d, section, index));
    setSelectedId(section.id);
    setAdding(false);
  };

  const duplicate = (id: string) => {
    const copyId = newId();
    edit((d) => duplicateSection(d, id, copyId));
    setSelectedId(copyId);
  };

  const remove = (id: string) => {
    edit((d) => removeSection(d, id));
    setSelectedId((current) => (current === id ? null : current));
  };

  return (
    <div className={`relative rounded-2xl border border-zinc-200/80 ${adding ? 'min-h-[80vh]' : ''}`}>
      <div className="flex items-center justify-between border-b border-zinc-200/80 bg-zinc-50/50 px-4 py-3">
        <span className="text-2xs font-extrabold uppercase tracking-widest text-zinc-400">
          {t('pageSections.title', { count: sections.length })}
        </span>
        <div className="flex items-center gap-2">
          <LanguageTabs value={locale} onChange={setLocale} />
          <button type="button" onClick={() => setAdding(true)} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-brand-green text-white font-bold text-2xs rounded-lg hover:bg-green-700 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> <T id="pageSections.add" />
          </button>
        </div>
      </div>

      {sections.length === 0 ? (
        <p className="p-4 text-2xs text-zinc-400"><T id="pageSections.empty" /></p>
      ) : (
        <ul className="divide-y divide-zinc-100">
          {sections.map((section, index) => {
            const def = byType.get(section.type);
            return (
              <li key={section.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedId(section.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedId(section.id); } }}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-zinc-50 cursor-pointer ${selectedId === section.id ? 'bg-brand-green/5' : ''}`}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-green/10 text-brand-green">
                    <SectionIcon type={section.type} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-bold text-zinc-800 truncate"><TServer text={def?.label ?? section.type} /></span>
                    {section.hidden && <span className="text-2xs text-amber-600 font-bold"><T id="pageSections.hidden" /></span>}
                  </span>
                  <span className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <IconBtn onClick={() => edit((d) => moveSection(d, index, index - 1))} disabled={index === 0}><ArrowUp className="w-3.5 h-3.5" /></IconBtn>
                    <IconBtn onClick={() => edit((d) => moveSection(d, index, index + 1))} disabled={index === sections.length - 1}><ArrowDown className="w-3.5 h-3.5" /></IconBtn>
                    <IconBtn onClick={() => edit((d) => setHidden(d, section.id, !section.hidden))}>{section.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}</IconBtn>
                    <IconBtn onClick={() => duplicate(section.id)}><Copy className="w-3.5 h-3.5" /></IconBtn>
                    <IconBtn danger onClick={() => remove(section.id)}><Trash2 className="w-3.5 h-3.5" /></IconBtn>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {selected && (
        <div className="border-t border-zinc-200/80 max-h-[600px] overflow-y-auto">
          <PropertiesPanel
            section={selected}
            sectionIndex={selectedIndex}
            definition={byType.get(selected.type)}
            styleFields={styleFields}
            locale={locale}
            issues={new Map()}
            edit={edit}
            onDuplicate={() => duplicate(selected.id)}
            onDelete={() => remove(selected.id)}
          />
        </div>
      )}

      {adding && (
        <AddSectionPanel definitions={definitions} positionLabel={t('pageSections.atEnd')} onPick={(type) => insertAt(type, sections.length)} onClose={() => setAdding(false)} />
      )}
    </div>
  );
}

function IconBtn({ onClick, disabled, danger, children }: { onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-md p-1.5 ${danger ? 'text-red-500 hover:bg-red-50' : 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700'} disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer`}
    >
      {children}
    </button>
  );
}

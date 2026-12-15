'use client';

import React, { useMemo, useState } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus, Trash2, Copy, Eye, EyeOff, GripVertical } from 'lucide-react';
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
 * A lighter-weight version of the full page editor (no live canvas preview) for adding a free-form list of
 * page-builder sections to another admin screen's own config. Reuses the same section library, drag-to-reorder and
 * field editors as /admin/pages, so a section looks and edits the same wherever it appears.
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

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = sections.findIndex((s) => s.id === active.id);
    const to = sections.findIndex((s) => s.id === over.id);
    if (from >= 0 && to >= 0) edit((d) => moveSection(d, from, to));
  };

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
    <div className="relative rounded-2xl border border-zinc-200/80">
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
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
            <ul className="divide-y divide-zinc-100">
              {sections.map((section) => {
                const def = byType.get(section.type);
                return (
                  <SortableRow
                    key={section.id}
                    section={section}
                    label={def?.label ?? section.type}
                    selected={selectedId === section.id}
                    onSelect={() => setSelectedId(section.id)}
                    onToggleHidden={() => edit((d) => setHidden(d, section.id, !section.hidden))}
                    onDuplicate={() => duplicate(section.id)}
                    onDelete={() => remove(section.id)}
                  />
                );
              })}
            </ul>
          </SortableContext>
        </DndContext>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4" onClick={() => setAdding(false)}>
          <div
            className="relative h-[75vh] max-h-[640px] w-[480px] max-w-full overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <AddSectionPanel definitions={definitions} positionLabel={t('pageSections.atEnd')} onPick={(type) => insertAt(type, sections.length)} onClose={() => setAdding(false)} />
          </div>
        </div>
      )}
    </div>
  );
}

function SortableRow({ section, label, selected, onSelect, onToggleHidden, onDuplicate, onDelete }: {
  section: PageSection;
  label: string;
  selected: boolean;
  onSelect: () => void;
  onToggleHidden: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { t } = useAdminText();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-1 px-2 ${selected ? 'bg-brand-green/5' : ''} ${isDragging ? 'z-10 relative opacity-70 shadow-lg' : ''}`}
    >
      <button
        type="button"
        aria-label={t('pageSections.reorder')}
        {...attributes}
        {...listeners}
        className="shrink-0 cursor-grab touch-none rounded-md p-1.5 text-zinc-300 hover:text-zinc-600 active:cursor-grabbing"
      >
        <GripVertical className="w-4 h-4" />
      </button>
      <button type="button" onClick={onSelect} className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left cursor-pointer">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-green/10 text-brand-green">
          <SectionIcon type={section.type} className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold text-zinc-800 truncate"><TServer text={label} /></span>
          {section.hidden && <span className="text-2xs text-amber-600 font-bold"><T id="pageSections.hidden" /></span>}
        </span>
      </button>
      <span className="flex items-center gap-0.5 shrink-0">
        <IconBtn onClick={onToggleHidden}>{section.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}</IconBtn>
        <IconBtn onClick={onDuplicate}><Copy className="w-3.5 h-3.5" /></IconBtn>
        <IconBtn danger onClick={onDelete}><Trash2 className="w-3.5 h-3.5" /></IconBtn>
      </span>
    </li>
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

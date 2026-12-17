'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus, GripVertical } from 'lucide-react';
import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import { useToast } from '@/components/ui/Toast';
import { LanguageTabs, type AdminLang } from '@/components/admin/shared/LanguageTabs';
import { useSectionTypes } from '@/hooks/page-builder/useSectionTypes';
import { AddSectionPanel } from './AddSectionPanel';
import { PropertiesPanel } from './PropertiesPanel';
import { SectionRow } from './SectionRow';
import { createSection, duplicateSection, insertSection, moveSection, newId, removeSection, setHidden } from '@/lib/page-builder/document';
import type { PageDocument, PageSection } from '@/lib/page-builder/types';

/** What a deleted section needs to come back exactly where it was. */
interface PendingUndo {
  section: PageSection;
  index: number;
  /** Its position in `displayOrder`, only relevant when `pinned` is used. */
  orderPosition?: number;
}

/** A fixed, non-deletable block (Hero, Featured Models, ...) that should sit in the same drag-to-reorder
 *  list as the free-form sections below it, instead of a separate static stack above them. */
export interface PinnedSlot {
  /** Stable key, used as its id in `order` — never a section's own id. */
  key: string;
  /** Shown in the "insert after ..." position picker when adding a new section. */
  label: string;
  /** The block's own editor UI (it keeps whatever chrome it already has). */
  content: React.ReactNode;
}

interface Props {
  sections: PageSection[];
  onChange: (sections: PageSection[]) => void;
  /** Fixed blocks to interleave with `sections` in one shared drag list. Omit for a plain, custom-sections-only list. */
  pinned?: PinnedSlot[];
  /** Display order of pinned keys + section ids. Required (and kept in sync by this component) when `pinned` is given. */
  order?: string[];
  onOrderChange?: (order: string[]) => void;
  /** Overrides the header's "Sections (N)" label — useful once pinned blocks make the count less meaningful. */
  title?: React.ReactNode;
  /**
   * Ask the host to confirm (and usually persist immediately) before a section is removed, instead of
   * deleting it straight away with only an undo toast. Pass this whenever the host has its own save step
   * it can run right after removal — e.g. Home Page and Service Page, which otherwise leave an admin
   * wondering why a delete "came back" after a refresh before they clicked the page's own Save button.
   * Leave it out for a host where sections are just another field saved with the rest of the form (e.g.
   * the Products editor), where the existing delete-with-undo-toast behaviour already fits.
   */
  onRequestDelete?: (section: PageSection) => void;
}

/**
 * A lighter-weight version of the full page editor (no live canvas preview) for adding a free-form list of
 * page-builder sections to another admin screen's own config. Reuses the same section library, drag-to-reorder and
 * field editors as /admin/pages, so a section looks and edits the same wherever it appears.
 *
 * With `pinned`, a screen's own fixed blocks join the same drag list as these free-form sections, so every
 * block on the page — built-in or custom — can be dragged into any order, not just the custom ones.
 */
export function EmbeddedSectionsEditor({ sections, onChange, pinned, order, onOrderChange, title, onRequestDelete }: Props) {
  const { t, tServer } = useAdminText();
  const { toast } = useToast();
  const { definitions, byType, styleFields } = useSectionTypes();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [locale, setLocale] = useState<AdminLang>('en');
  const pendingUndoRef = useRef<PendingUndo | null>(null);

  const doc: PageDocument = useMemo(() => ({ schemaVersion: 1, meta: {}, seo: { noIndex: false }, sections }), [sections]);
  const edit = (change: (d: PageDocument) => PageDocument) => onChange(change(doc).sections);

  const pinnedByKey = useMemo(() => new Map((pinned ?? []).map((p) => [p.key, p])), [pinned]);
  const sectionsById = useMemo(() => new Map(sections.map((s) => [s.id, s])), [sections]);

  // Without `pinned`, the list is just the sections in their own array order (unchanged behaviour).
  // With it, `order` (pinned keys + section ids) drives display, reconciled so a stale/missing order
  // never drops or duplicates a row.
  const displayOrder = useMemo(() => {
    if (!pinned) return sections.map((s) => s.id);
    const seen = new Set<string>();
    const resolved: string[] = [];
    for (const id of order ?? []) {
      if (seen.has(id) || !(pinnedByKey.has(id) || sectionsById.has(id))) continue;
      resolved.push(id);
      seen.add(id);
    }
    for (const p of pinned) if (!seen.has(p.key)) { resolved.push(p.key); seen.add(p.key); }
    for (const s of sections) if (!seen.has(s.id)) { resolved.push(s.id); seen.add(s.id); }
    return resolved;
  }, [pinned, pinnedByKey, sections, sectionsById, order]);

  const labelForId = (id: string) => pinnedByKey.get(id)?.label ?? (() => {
    const s = sectionsById.get(id);
    return s ? (byType.get(s.type)?.label ?? s.type) : '';
  })();

  // null = no explicit override yet: default follows whatever row is selected (or the end, if none is),
  // so the admin can place a section anywhere either by selecting what it should follow first, or by
  // picking a position directly from the dropdown in the Add-section panel.
  const [addPositionOverride, setAddPositionOverride] = useState<number | null>(null);
  const selectedDisplayIndex = selectedId ? displayOrder.indexOf(selectedId) : -1;
  const addPosition = addPositionOverride ?? (selectedDisplayIndex >= 0 ? selectedDisplayIndex + 1 : displayOrder.length);

  const positionLabelFor = (position: number) => {
    const previousLabel = position > 0 ? labelForId(displayOrder[position - 1]) : undefined;
    return position === 0
      ? t('pageSections.atTop')
      : position >= displayOrder.length
        ? t('pageSections.atEnd')
        : previousLabel
          ? t('pageSections.after', { name: tServer(previousLabel) })
          : t('pageSections.afterPrevious');
  };
  const positionLabel = positionLabelFor(addPosition);
  // Every slot a new section could land in, named by what it would follow — lets the admin pick an exact
  // spot directly instead of having to select a row in the outline first.
  const positionOptions = [
    { value: 0, label: t('pageSections.atTop') },
    ...displayOrder.map((_, i) => ({ value: i + 1, label: positionLabelFor(i + 1) })),
  ];

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    if (pinned) {
      const from = displayOrder.indexOf(String(active.id));
      const to = displayOrder.indexOf(String(over.id));
      if (from >= 0 && to >= 0) onOrderChange?.(arrayMove(displayOrder, from, to));
      return;
    }
    const from = sections.findIndex((s) => s.id === active.id);
    const to = sections.findIndex((s) => s.id === over.id);
    if (from >= 0 && to >= 0) edit((d) => moveSection(d, from, to));
  };

  const insertAt = (type: string, position: number) => {
    const definition = byType.get(type);
    if (!definition) return;
    const section = createSection(definition, undefined, styleFields);
    if (pinned) {
      onChange([...sections, section]);
      onOrderChange?.([...displayOrder.slice(0, position), section.id, ...displayOrder.slice(position)]);
    } else {
      edit((d) => insertSection(d, section, position));
    }
    setSelectedId(section.id);
    setAdding(false);
  };

  const duplicate = (id: string) => {
    const copyId = newId();
    edit((d) => duplicateSection(d, id, copyId));
    if (pinned) {
      const at = displayOrder.indexOf(id);
      onOrderChange?.([...displayOrder.slice(0, at + 1), copyId, ...displayOrder.slice(at + 1)]);
    }
    setSelectedId(copyId);
  };

  const remove = (id: string) => {
    const index = sections.findIndex((s) => s.id === id);
    const section = sectionsById.get(id);
    if (!section || index < 0) return;
    if (onRequestDelete) {
      onRequestDelete(section);
      return;
    }
    pendingUndoRef.current = { section, index, orderPosition: pinned ? displayOrder.indexOf(id) : undefined };
    edit((d) => removeSection(d, id));
    if (pinned) onOrderChange?.(displayOrder.filter((i) => i !== id));
    setSelectedId((current) => (current === id ? null : current));
    toast.info(t('editor.outline.deleted'));
  };

  // Mirrors the full page editor's Ctrl/Cmd+Z-to-undo-a-delete behaviour (see EditorShell), so a section
  // deleted from this lighter embedded editor is just as recoverable, not silently gone until Save.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.key === 'z' || e.key === 'Z') || !(e.metaKey || e.ctrlKey) || e.shiftKey) return;
      const pending = pendingUndoRef.current;
      if (!pending) return;
      e.preventDefault();
      pendingUndoRef.current = null;
      const restored = [...sections.slice(0, pending.index), pending.section, ...sections.slice(pending.index)];
      onChange(restored);
      if (pinned && pending.orderPosition !== undefined) {
        onOrderChange?.([...displayOrder.slice(0, pending.orderPosition), pending.section.id, ...displayOrder.slice(pending.orderPosition)]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sections, onChange, pinned, displayOrder, onOrderChange]);

  return (
    <div className="relative rounded-2xl border border-zinc-200/80">
      <div className="flex items-center justify-between border-b border-zinc-200/80 bg-zinc-50/50 px-4 py-3">
        <span className="text-2xs font-extrabold uppercase tracking-widest text-zinc-400">
          {title ?? t('pageSections.title', { count: sections.length })}
        </span>
        <div className="flex items-center gap-2">
          <LanguageTabs value={locale} onChange={setLocale} />
          <button type="button" onClick={() => { setAddPositionOverride(null); setAdding(true); }} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-brand-green text-white font-bold text-2xs rounded-lg hover:bg-green-700 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> <T id="pageSections.add" />
          </button>
        </div>
      </div>

      {adding && (
        <div className="border-b border-zinc-200/80 p-3">
          <AddSectionPanel
            inline
            definitions={definitions}
            positionLabel={positionLabel}
            positionOptions={positionOptions}
            position={addPosition}
            onPositionChange={setAddPositionOverride}
            onPick={(type) => insertAt(type, addPosition)}
            onClose={() => setAdding(false)}
          />
        </div>
      )}

      {displayOrder.length === 0 ? (
        <p className="p-4 text-2xs text-zinc-400"><T id="pageSections.empty" /></p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={displayOrder} strategy={verticalListSortingStrategy}>
            <ul className="divide-y divide-zinc-100">
              {displayOrder.map((id) => {
                const slot = pinnedByKey.get(id);
                if (slot) return <PinnedRow key={id} id={id} slot={slot} />;

                const section = sectionsById.get(id);
                if (!section) return null;
                const def = byType.get(section.type);
                const isSelected = selectedId === section.id;
                return (
                  <React.Fragment key={id}>
                    <SectionRow
                      section={section}
                      label={def?.label ?? section.type}
                      selected={isSelected}
                      onSelect={() => setSelectedId((current) => (current === section.id ? null : section.id))}
                      onToggleHidden={() => edit((d) => setHidden(d, section.id, !section.hidden))}
                      onDuplicate={() => duplicate(section.id)}
                      onDelete={() => remove(section.id)}
                    />
                    {isSelected && (
                      <li className="border-t border-zinc-100 bg-zinc-50/40 max-h-[600px] overflow-y-auto">
                        <PropertiesPanel
                          section={section}
                          sectionIndex={sections.findIndex((s) => s.id === section.id)}
                          definition={def}
                          styleFields={styleFields}
                          locale={locale}
                          issues={new Map()}
                          edit={edit}
                          onDuplicate={() => duplicate(section.id)}
                          onDelete={() => remove(section.id)}
                        />
                      </li>
                    )}
                  </React.Fragment>
                );
              })}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

function PinnedRow({ id, slot }: { id: string; slot: PinnedSlot }) {
  const { t } = useAdminText();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-start gap-1 px-2 py-2 ${isDragging ? 'z-10 relative opacity-70 shadow-lg' : ''}`}
    >
      <button
        type="button"
        aria-label={t('pageSections.reorder')}
        {...attributes}
        {...listeners}
        className="mt-3 shrink-0 cursor-grab touch-none rounded-md p-1.5 text-zinc-300 hover:text-zinc-600 active:cursor-grabbing"
      >
        <GripVertical className="w-4 h-4" />
      </button>
      <div className="min-w-0 flex-1 py-1">{slot.content}</div>
    </li>
  );
}

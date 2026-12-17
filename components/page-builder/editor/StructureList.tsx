'use client';

import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import { SectionRow } from './SectionRow';
import type { PageSection, SectionDefinition } from '@/lib/page-builder/types';

export const STRUCTURE_END_ID = 'structure-end';

interface Props {
  sections: PageSection[];
  definitions: Map<string, SectionDefinition>;
  selectedId: string | null;
  /** While a library card is dragged, the id of the row it would be inserted before. */
  dropTargetId: string | null;
  dragging: boolean;
  onSelect: (id: string) => void;
  onToggleHidden: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}

/** The page outline: every section in order. Drag a row (or use the keyboard) to reorder. */
export function StructureList({ sections, definitions, selectedId, dropTargetId, dragging, onSelect, onToggleHidden, onDuplicate, onDelete, onAdd }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: STRUCTURE_END_ID });
  const { t } = useAdminText();
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
        <div>
          <h2 className="text-sm font-extrabold text-zinc-900"><T id="editor.outline.title" /></h2>
          <p className="text-2xs text-zinc-500">{t('editor.outline.count', { count: sections.length })}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          <ul className="space-y-1.5" aria-label={t('editor.outline.title')}>
            {sections.map((section) => (
              <SectionRow key={section.id} section={section} label={definitions.get(section.type)?.label ?? section.type}
                selected={section.id === selectedId} dropBefore={dragging && dropTargetId === section.id}
                onSelect={onSelect} onToggleHidden={onToggleHidden} onDuplicate={onDuplicate} onDelete={onDelete} />
            ))}
          </ul>
        </SortableContext>
        <div ref={setNodeRef} className={cn('mt-1.5 rounded-lg transition-colors', dragging && 'min-h-10', isOver && 'bg-brand-green/10 outline-dashed outline-2 outline-brand-green')}>
          {sections.length === 0 && !dragging && (
            <p className="rounded-lg border border-dashed border-zinc-300 px-3 py-6 text-center text-xs text-zinc-500"><T id="editor.outline.empty" /></p>
          )}
        </div>
      </div>

      <div className="border-t border-zinc-200 p-3">
        <button type="button" onClick={onAdd}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-green px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-green-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green">
          <Plus className="h-4 w-4" aria-hidden /> <T id="editor.outline.add" />
        </button>
      </div>
    </div>
  );
}

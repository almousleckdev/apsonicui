'use client';

import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Copy, Eye, EyeOff, GripVertical, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { sectionSummary } from '@/lib/page-builder/document';
import { TServer } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import { SectionIcon } from '../renderer/registry';
import type { PageSection } from '@/lib/page-builder/types';

interface Props {
  section: PageSection;
  label: string;
  selected: boolean;
  /** While a library card is dragged over this row (the full page editor's canvas drop target). */
  dropBefore?: boolean;
  onSelect: (id: string) => void;
  onToggleHidden: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

/**
 * One row in a page's section outline: drag handle, icon, label, a one-line content summary, and
 * hide/duplicate/delete actions. Shared by the full page editor's outline (StructureList) and the
 * lighter editor embedded in other admin screens (EmbeddedSectionsEditor), so a section looks and
 * behaves the same everywhere it can be edited.
 */
export function SectionRow({ section, label, selected, dropBefore, onSelect, onToggleHidden, onDuplicate, onDelete }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const { t, tServer } = useAdminText();
  const summary = sectionSummary(section);
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'group relative rounded-lg border bg-white',
        selected ? 'border-brand-green ring-1 ring-brand-green' : 'border-zinc-200 hover:border-zinc-300',
        isDragging && 'z-10 opacity-60 shadow-lg',
      )}
    >
      {dropBefore && <span className="absolute -top-1 inset-x-0 h-0.5 rounded bg-brand-green" aria-hidden />}
      <div className="flex items-center">
        <button
          type="button"
          aria-label={t('editor.outline.reorder', { name: tServer(label) })}
          {...attributes}
          {...listeners}
          className="cursor-grab touch-none rounded-l-lg px-1.5 py-3 text-zinc-300 hover:text-zinc-600 active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-brand-green"
        >
          <GripVertical className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => onSelect(section.id)}
          aria-current={selected ? 'true' : undefined}
          className="flex min-w-0 flex-1 items-center gap-2.5 py-2 pr-1 text-left"
        >
          <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-md', selected ? 'bg-brand-green text-white' : 'bg-zinc-100 text-zinc-500')}>
            <SectionIcon type={section.type} className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className={cn('block truncate text-xs font-bold', section.hidden ? 'text-zinc-400 line-through' : 'text-zinc-800')}><TServer text={label} /></span>
            {summary && <span className="block truncate text-2xs text-zinc-400">{summary}</span>}
          </span>
        </button>
        <span className="flex shrink-0 items-center pr-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
          <SectionRowButton label={t(section.hidden ? 'editor.outline.show' : 'editor.outline.hide')} onClick={() => onToggleHidden(section.id)}>
            {section.hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </SectionRowButton>
          <SectionRowButton label={t('editor.outline.duplicate')} onClick={() => onDuplicate(section.id)}><Copy className="h-3.5 w-3.5" /></SectionRowButton>
          <SectionRowButton label={t('editor.outline.delete')} danger onClick={() => onDelete(section.id)}><Trash2 className="h-3.5 w-3.5" /></SectionRowButton>
        </span>
      </div>
    </li>
  );
}

export function SectionRowButton({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn('rounded p-1 text-zinc-400 transition-colors cursor-pointer', danger ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-zinc-100 hover:text-zinc-800')}
    >
      {children}
    </button>
  );
}

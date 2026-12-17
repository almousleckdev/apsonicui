'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { T, TServer } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import { SectionIcon } from '../renderer/registry';
import type { SectionDefinition } from '@/lib/page-builder/types';

interface PositionOption {
  value: number;
  label: string;
}

interface Props {
  definitions: SectionDefinition[];
  /** Where the new section will go, described for the heading ("after Hero banner", "at the end"). */
  positionLabel: string;
  onPick: (type: string) => void;
  onClose: () => void;
  /** The full-screen Pages editor floats this as a drawer with drag-to-outline support. Anywhere else
   *  (an admin form's own "Additional sections" list) it should sit in the normal page flow instead. */
  inline?: boolean;
  /** Inline mode only: every slot the new section could land in, so the admin can pick one directly
   *  instead of having to select a row in the outline first. */
  positionOptions?: PositionOption[];
  position?: number;
  onPositionChange?: (position: number) => void;
}

const CATEGORY_ORDER = ['Banners', 'Content', 'Media', 'Showcase', 'Social proof', 'Conversion', 'Layout'];

/** The section library: click a card to insert it, or (in the full editor) drag it onto the outline on the left. */
export function AddSectionPanel({ definitions, positionLabel, onPick, onClose, inline = false, positionOptions, position, onPositionChange }: Props) {
  const [query, setQuery] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const { t, server } = useAdminText();

  useEffect(() => {
    search.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    // People search in whichever language they read, so both versions of a name are searched.
    const searchable = (d: SectionDefinition) => [d.label, d.description, d.category].flatMap((text) => { const b = server(text); return [b.en, b.zh]; }).join(' ').toLowerCase();
    const matches = definitions.filter((d) => !q || searchable(d).includes(q));
    const map = new Map<string, SectionDefinition[]>();
    for (const d of matches) map.set(d.category, [...(map.get(d.category) ?? []), d]);
    return [...map.entries()].sort(([a], [b]) => (CATEGORY_ORDER.indexOf(a) + 100) % 100 - (CATEGORY_ORDER.indexOf(b) + 100) % 100);
  }, [definitions, query, server]);

  return (
    <div
      role={inline ? undefined : 'dialog'}
      aria-label={inline ? undefined : t('editor.library.title')}
      className={cn(
        'flex flex-col bg-white',
        inline
          ? 'max-h-[460px] rounded-xl border border-zinc-200'
          : 'absolute inset-y-0 left-0 z-30 w-[420px] max-w-full border-r border-zinc-200 shadow-2xl',
      )}
    >
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
        <div>
          <h2 className="text-sm font-extrabold text-zinc-900"><T id="editor.library.title" /></h2>
          <p className="text-2xs text-zinc-500">{t(inline ? 'editor.library.hintInline' : 'editor.library.hint', { position: positionLabel })}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={t('common.close')} className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800"><X className="h-4 w-4" /></button>
      </div>
      {inline && positionOptions && positionOptions.length > 0 && onPositionChange && (
        <div className="border-b border-zinc-200 px-4 py-2.5">
          <label className="mb-1 block text-2xs font-bold text-zinc-500">{t('pageSections.position')}</label>
          <select
            value={position}
            onChange={(e) => onPositionChange(Number(e.target.value))}
            className="w-full rounded-lg border border-zinc-200 bg-white py-1.5 px-2 text-xs font-semibold text-zinc-800 focus:border-brand-green focus:outline-none focus:ring-2 focus:ring-brand-green/20"
          >
            {positionOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      )}
      <div className="border-b border-zinc-200 p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden />
          <input ref={search} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('editor.library.search')} aria-label={t('editor.library.search')}
            className="w-full rounded-lg border border-zinc-200 py-2 pl-9 pr-3 text-sm focus:border-brand-green focus:outline-none focus:ring-2 focus:ring-brand-green/20" />
        </div>
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {groups.length === 0 && <p className="py-10 text-center text-sm text-zinc-500">{t('editor.library.noMatch', { query })}</p>}
        {groups.map(([category, items]) => (
          <section key={category}>
            <h3 className="mb-2 text-2xs font-extrabold uppercase tracking-[0.15em] text-zinc-400"><TServer text={category} /></h3>
            <ul className={cn('grid gap-2', inline ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2')}>
              {items.map((d) => <LibraryCard key={d.type} definition={d} onPick={onPick} draggable={!inline} />)}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function LibraryCard({ definition, onPick, draggable }: { definition: SectionDefinition; onPick: (type: string) => void; draggable: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `lib:${definition.type}`, data: { kind: 'library', type: definition.type } });
  return (
    <li>
      <button ref={draggable ? setNodeRef : undefined} type="button" {...(draggable ? attributes : {})} {...(draggable ? listeners : {})} onClick={() => onPick(definition.type)}
        className={cn('flex h-full w-full flex-col items-start gap-2 rounded-xl border border-zinc-200 bg-white p-3 text-left transition-all hover:border-brand-green hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-green', draggable && 'cursor-grab touch-none active:cursor-grabbing', draggable && isDragging && 'opacity-40')}>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-green/10 text-brand-green"><SectionIcon type={definition.type} className="h-4 w-4" /></span>
        <span className="text-xs font-extrabold text-zinc-900"><TServer text={definition.label} /></span>
        <span className="line-clamp-2 text-2xs leading-snug text-zinc-500"><TServer text={definition.description} /></span>
      </button>
    </li>
  );
}

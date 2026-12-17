import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { T } from '@/components/admin/T';
import type { AdminKey } from '@/lib/i18n/admin/catalog';

/**
 * A pinned-slot placeholder for a built-in block whose content lives on another admin screen
 * (Service & Support and News on the homepage, Branch Offices on /services) — just a label, a link to
 * where it's actually managed, and, where the page has one, a show/hide toggle.
 */
export function FeedSectionCard({ labelId, hintId, manageHref, icon: Icon, visible, onVisibleChange }: {
  labelId: AdminKey;
  hintId: AdminKey;
  manageHref: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Omit when this block has no visibility flag of its own (always shown). */
  visible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-zinc-100 bg-white px-4 py-3 shadow-sm">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-black text-zinc-900"><T id={labelId} /></p>
        <p className="text-2xs font-medium text-zinc-400"><T id={hintId} /></p>
      </div>
      <a href={manageHref} target="_blank" rel="noopener noreferrer" className="shrink-0 text-2xs font-bold text-brand-green hover:underline">
        <T id="home.manageLink" />
      </a>
      {onVisibleChange && (
        <button
          type="button"
          onClick={() => onVisibleChange(!visible)}
          aria-label={visible ? 'Hide section' : 'Show section'}
          className="shrink-0 rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
        >
          {visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
        </button>
      )}
    </div>
  );
}

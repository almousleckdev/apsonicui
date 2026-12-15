'use client';

import React from 'react';
import { ExternalLink, CheckCircle2, AlertCircle } from 'lucide-react';
import { T } from '@/components/admin/T';
import type { AdminKey } from '@/lib/i18n/admin/catalog';

const BUTTON = 'inline-flex items-center gap-1.5 px-3 py-1.5 font-bold text-2xs uppercase tracking-wider rounded-lg transition-all cursor-pointer';

interface AdminFormToolbarProps {
  titleId: AdminKey;
  subtitleId: AdminKey;
  /** The config changed since the last successful load or save. */
  isDirty: boolean;
  /** Shows a brief "saved" confirmation right after a successful save. */
  justSaved: boolean;
  /** The initial load failed with something other than "not configured yet" (a real error). */
  loadError: boolean;
  onRetry: () => void;
  onReset: () => void;
  /** Opens the live public page this config feeds, in a new tab. Omit if there is none. */
  viewHref?: string;
  /** Tooltip shown on the disabled Save button while loadError is true. */
  disabledSaveTitle?: string;
  /** An extra action button (e.g. "Add") rendered before Reset/Save. */
  children?: React.ReactNode;
}

/**
 * One toolbar shape (title/subtitle, unsaved/saved state, Reset, Save, an optional View link)
 * shared by every admin config editor, instead of each screen hand-rolling its own header.
 */
export function AdminFormToolbar({
  titleId,
  subtitleId,
  isDirty,
  justSaved,
  loadError,
  onRetry,
  onReset,
  viewHref,
  disabledSaveTitle,
  children,
}: AdminFormToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-4 py-3 rounded-2xl border border-zinc-100 shadow-sm">
      <div>
        <h1 className="text-base font-extrabold text-zinc-900 tracking-tight"><T id={titleId} layout="stack" /></h1>
        <p className="text-2xs text-zinc-500 font-medium"><T id={subtitleId} /></p>
      </div>

      <div className="flex items-center gap-2">
        {loadError && (
          <button type="button" onClick={onRetry} className={`${BUTTON} bg-red-50 hover:bg-red-100 text-red-700`}>
            <AlertCircle className="w-3.5 h-3.5" /> <T id="common.retry" />
          </button>
        )}
        {!loadError && isDirty && (
          <span className="flex items-center gap-1.5 text-amber-600 text-2xs font-bold bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200/60">
            <T id="common.unsavedChanges" />
          </span>
        )}
        {!loadError && !isDirty && justSaved && (
          <span className="flex items-center gap-1.5 text-emerald-600 text-2xs font-bold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200/60 animate-in fade-in">
            <CheckCircle2 className="w-3.5 h-3.5" /> <T id="common.saved" />
          </span>
        )}
        {viewHref && (
          <a
            href={viewHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`${BUTTON} border border-zinc-200 text-zinc-600 hover:bg-zinc-50`}
          >
            <ExternalLink className="w-3.5 h-3.5" /> <T id="common.view" />
          </a>
        )}
        {children}
        <button type="button" onClick={onReset} className={`${BUTTON} bg-zinc-100 hover:bg-zinc-200 text-zinc-700`}>
          <T id="common.reset" />
        </button>
        <button
          type="submit"
          disabled={loadError}
          title={loadError ? disabledSaveTitle : undefined}
          className={`${BUTTON} bg-brand-green text-white hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed`}
        >
          <T id="common.save" />
        </button>
      </div>
    </div>
  );
}

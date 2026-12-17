import React from 'react';
import { PageRenderer } from './PageRenderer';
import type { Locale, PageSection } from '@/lib/page-builder/types';

interface Props<K extends string> {
  order: string[];
  /** One render function per fixed-block key; a custom section's id simply isn't in here. */
  renderers: Record<K, () => React.ReactNode>;
  customSections: PageSection[];
  locale: Locale;
}

/**
 * Walks a reconciled display order, rendering each id as either its fixed-block renderer or (for a
 * custom section's id) the page-builder's own renderer. Shared by the public homepage, its admin
 * preview, and /services, so built-in and custom blocks are laid out identically everywhere.
 *
 * A custom section gets the same bottom hairline the built-in blocks already use between each other
 * (see ServiceSupport/VoicesSection/NewsSection) — without it, a plain section dropped between two
 * bordered ones reads as a much bigger gap than it measures, since there's nothing to anchor the eye.
 */
export function OrderedSections<K extends string>({ order, renderers, customSections, locale }: Props<K>) {
  const customById = new Map(customSections.map((s) => [s.id, s]));
  return (
    <>
      {order.map((id) => {
        const renderFixed = renderers[id as K];
        if (renderFixed) return <React.Fragment key={id}>{renderFixed()}</React.Fragment>;
        const section = customById.get(id);
        if (!section || section.hidden) return null;
        return (
          <div key={id} className="border-b border-zinc-100">
            <PageRenderer document={{ schemaVersion: 1, meta: {}, seo: {}, sections: [section] }} locale={locale} standalone={false} />
          </div>
        );
      })}
    </>
  );
}

'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

interface PageChromeContextValue {
  transparentHeader: boolean;
  setTransparentHeader: (value: boolean) => void;
}

// No-op default (not null): PageRenderer is also reused inside admin-only previews — e.g. the Products
// editor's preview modal — that have no site header and so never mount PageChromeProvider. Those callers
// should quietly do nothing, not crash.
const noop = () => {};
const PageChromeContext = createContext<PageChromeContextValue>({ transparentHeader: false, setTransparentHeader: noop });

/**
 * Lets the page currently rendering tell the site header whether it should be transparent on load,
 * instead of the header guessing from a hardcoded list of paths — which silently goes stale the moment
 * a new page with a full-bleed hero is created (a hardcoded path list has no way to know about it).
 * Mount once, above both the header and the page content, so both can share the same value.
 */
export function PageChromeProvider({ children }: { children: React.ReactNode }) {
  const [transparentHeader, setTransparentHeader] = useState(false);
  return (
    <PageChromeContext.Provider value={{ transparentHeader, setTransparentHeader }}>
      {children}
    </PageChromeContext.Provider>
  );
}

function usePageChrome(): PageChromeContextValue {
  return useContext(PageChromeContext);
}

/**
 * Call from a page's own content to declare whether the fixed site header should be transparent over
 * it right now (typically: this page's first visible section is a full-bleed hero). Clears itself on
 * unmount so the setting never leaks onto the next page navigated to.
 */
export function useSetTransparentHeader(value: boolean) {
  const { setTransparentHeader } = usePageChrome();
  useEffect(() => {
    setTransparentHeader(value);
    return () => setTransparentHeader(false);
  }, [value, setTransparentHeader]);
}

/** Read by the site header itself. */
export function useTransparentHeaderFlag(): boolean {
  return usePageChrome().transparentHeader;
}

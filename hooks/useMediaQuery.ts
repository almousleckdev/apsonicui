import { useSyncExternalStore } from 'react';

function subscribe(query: string, onChange: () => void) {
  const mql = window.matchMedia(query);
  mql.addEventListener('change', onChange);
  return () => mql.removeEventListener('change', onChange);
}

/**
 * Tracks whether a media query currently matches. Returns `null` on the
 * server and before hydration, so callers can avoid rendering anything
 * (including a desktop/mobile default) before the real viewport is known.
 */
export function useMediaQuery(query: string): boolean | null {
  return useSyncExternalStore(
    (onChange) => subscribe(query, onChange),
    () => window.matchMedia(query).matches,
    () => null,
  );
}

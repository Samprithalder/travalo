import { useEffect, useState } from 'react';

/** Shared spring config — Emil Kowalski spec */
export const spring = {
  stiff: { type: 'spring', stiffness: 500, damping: 35 } as const,      // ~180ms
  medium: { type: 'spring', stiffness: 400, damping: 30 } as const,    // ~200ms
  soft: { type: 'spring', stiffness: 300, damping: 25 } as const,      // ~300ms
  snappy: { type: 'spring', stiffness: 600, damping: 40 } as const,    // ~120ms
  gentle: { type: 'spring', stiffness: 200, damping: 20 } as const,    // ~400ms
} as const;

/** Press scale for tactile feedback */
export const pressScale = 0.97 as const;

/** Hook: returns true if user prefers reduced motion */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mediaQuery.matches);

    const handler = (event: MediaQueryListEvent) => setReduced(event.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  return reduced;
}

/** Returns spring config or instant transition based on reduced motion */
export function getTransition<T extends Record<string, unknown>>(reduced: boolean, config: T): T | { duration: 0 } {
  return reduced ? { duration: 0 } : config;
}
import type { RateResponse } from './types';

const STORAGE_KEYS = {
  RATES: 'travalo:rates',
  SELECTIONS: 'travalo:selections',
  LAST_FETCH: 'travalo:lastFetch',
} as const;

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export function saveRates(rates: RateResponse): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS.RATES, JSON.stringify(rates));
    localStorage.setItem(STORAGE_KEYS.LAST_FETCH, Date.now().toString());
  } catch {
    // Quota exceeded, ignore
  }
}

export function loadRates(): RateResponse | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.RATES);
    if (!stored) return null;
    const parsed = JSON.parse(stored) as RateResponse;
    const lastFetch = Number(localStorage.getItem(STORAGE_KEYS.LAST_FETCH) ?? '0');
    if (Date.now() - lastFetch > CACHE_TTL_MS) return null;
    return { ...parsed, source: 'cache' };
  } catch {
    return null;
  }
}

export function saveSelections(fromCode: string, toCode: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS.SELECTIONS, JSON.stringify({ fromCode, toCode }));
  } catch {
    // Ignore
  }
}

export function loadSelections(): { fromCode: string; toCode: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.SELECTIONS);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export function isCacheValid(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const lastFetch = Number(localStorage.getItem(STORAGE_KEYS.LAST_FETCH) ?? '0');
    return lastFetch > 0 && Date.now() - lastFetch < CACHE_TTL_MS;
  } catch {
    return false;
  }
}
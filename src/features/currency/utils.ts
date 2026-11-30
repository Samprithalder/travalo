import { CURRENCY_MAP } from './currencies';

/** Format number with locale-aware grouping, max 4 decimals, no trailing zeros.
 *  Never includes a currency symbol — the UI renders the symbol separately. */
export function formatNumber(value: number): string {
  const abs = Math.abs(value);
  const decimals = abs >= 100 ? 0 : abs >= 1 ? 2 : abs >= 0.01 ? 3 : 4;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(value);
}

/** Format an exchange rate with enough precision to stay accurate. */
export function formatRate(value: number): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(value);
}

/** Turn a number into a clean input string without grouping separators. */
export function toInputValue(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '';
  return String(Number(value.toFixed(6)));
}

/** Parse input string to number, handling commas, currency symbols */
export function parseAmount(input: string): number {
  const cleaned = input.replace(/[^\d.-]/g, '');
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : 0;
}

/** Validate currency code exists in our list */
export function isValidCurrency(code: string): boolean {
  return code in CURRENCY_MAP;
}

/** Debounce helper for client-side rate refresh */
export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  ms: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), ms);
  };
}

/** Quick amount presets for travel */
export const QUICK_AMOUNTS = [1, 5, 10, 25, 50, 100, 500] as const;
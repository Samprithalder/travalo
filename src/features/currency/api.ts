import type { RateResponse } from './types';
import { CURRENCY_MAP } from './currencies';

const CURRENCYFREAKS_URL = 'https://open-rates.currencyfreaks.com/v2.0/rates/latest';
const REVALIDATE_SECONDS = 3600; // 1 hour

/** Static fallback rates (USD base) — updated periodically */
const FALLBACK_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 149.5,
  AED: 3.67,
  CHF: 0.88,
  CAD: 1.36,
  AUD: 1.52,
  SGD: 1.34,
  CNY: 7.24,
  INR: 83.1,
  KRW: 1320,
  BRL: 4.95,
  MXN: 17.8,
  ZAR: 18.3,
};

/** Server-side fetch with caching and fallback */
export async function fetchRates(): Promise<RateResponse> {
  const apiKey = process.env.CURRENCYFREAKS_API_KEY;
  const url = apiKey ? `${CURRENCYFREAKS_URL}?apikey=${apiKey}` : CURRENCYFREAKS_URL;

  try {
    const response = await fetch(url, {
      next: { revalidate: REVALIDATE_SECONDS },
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    const rates = data.rates as Record<string, string>;

    // Normalize to our currency codes, base USD
    const normalized: Record<string, number> = { USD: 1 };
    for (const code of Object.keys(CURRENCY_MAP)) {
      if (rates[code]) {
        normalized[code] = parseFloat(rates[code]);
      }
    }

    return {
      base: 'USD',
      date: data.date || new Date().toISOString().split('T')[0],
      rates: normalized,
      timestamp: Date.now(),
      source: 'live',
    };
  } catch {
    // Fallback to static rates
    return {
      base: 'USD',
      date: new Date().toISOString().split('T')[0],
      rates: FALLBACK_RATES,
      timestamp: Date.now(),
      source: 'fallback',
    };
  }
}

/** Convert amount using rates (base USD) */
export function convertAmount(
  amount: number,
  fromCode: string,
  toCode: string,
  rates: Record<string, number>
): number {
  const fromRate = rates[fromCode] ?? 1;
  const toRate = rates[toCode] ?? 1;
  return (amount / fromRate) * toRate;
}

/** Get rate fromCode → toCode */
export function getRate(fromCode: string, toCode: string, rates: Record<string, number>): number {
  const fromRate = rates[fromCode] ?? 1;
  const toRate = rates[toCode] ?? 1;
  return toRate / fromRate;
}
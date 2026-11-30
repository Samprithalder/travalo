import type { RateResponse } from './types';
import { CURRENCY_MAP } from './currencies';

const FRANKFURTER_URL = 'https://api.frankfurter.app';
const REVALIDATE_SECONDS = 3600; // 1 hour

/** Static fallback rates (USD base) — covers all currencies in our list */
const FALLBACK_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 149.5,
  CHF: 0.88,
  CAD: 1.36,
  AUD: 1.52,
  CNY: 7.24,
  INR: 83.1,
  KRW: 1320,
  SGD: 1.34,
  HKD: 7.78,
  NZD: 1.62,
  SEK: 10.6,
  NOK: 10.8,
  DKK: 6.85,
  PLN: 3.95,
  CZK: 22.8,
  HUF: 365,
  RON: 4.55,
  BGN: 1.8,
  HRK: 6.9,
  RUB: 92,
  TRY: 32,
  ILS: 3.7,
  AED: 3.67,
  SAR: 3.75,
  QAR: 3.64,
  KWD: 0.306,
  BHD: 0.376,
  OMR: 0.385,
  JOD: 0.709,
  LBP: 89500,
  EGP: 30.9,
  MAD: 9.9,
  TND: 3.1,
  ZAR: 18.3,
  NGN: 780,
  KES: 129,
  GHS: 12.5,
  BRL: 4.95,
  MXN: 17.8,
  ARS: 350,
  CLP: 880,
  COP: 3950,
  PEN: 3.7,
  UYU: 39.5,
  VND: 24500,
  THB: 35.5,
  PHP: 56.5,
  IDR: 15500,
  MYR: 4.45,
  PKR: 278,
  BDT: 109,
  LKR: 325,
  NPR: 133,
  UAH: 37.5,
  BYN: 3.2,
  GEL: 2.65,
  AMD: 395,
  AZN: 1.7,
  KZT: 455,
  UZS: 12500,
  MNT: 3350,
  TWD: 31.5,
};

/** Server-side fetch with caching and fallback using Frankfurter API (free, no API key) */
export async function fetchRates(): Promise<RateResponse> {
  // Request USD as base currency
  const url = `${FRANKFURTER_URL}/latest?from=USD`;

  try {
    const response = await fetch(url, {
      next: { revalidate: REVALIDATE_SECONDS },
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    // Frankfurter returns: { amount: 1, base: "USD", date: "2024-01-15", rates: { EUR: 0.92, ... } }
    const rates = data.rates as Record<string, number>;

    // Frankfurter only covers ~30 ECB currencies. Start from the fallback table
    // so every currency in our list has a rate, then override with live values.
    // Without this, unsupported currencies silently converted at a 1:1 rate.
    const normalized: Record<string, number> = { ...FALLBACK_RATES, USD: 1 };
    for (const code of Object.keys(CURRENCY_MAP)) {
      const live = rates[code];
      if (typeof live === 'number' && Number.isFinite(live) && live > 0) {
        normalized[code] = live;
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
export interface Currency {
  code: string;
  name: string;
  flag: string;        // Emoji flag
  symbol: string;
  symbolNative?: string;
}

export interface RateResponse {
  base: string;
  date: string;
  rates: Record<string, number>;
  timestamp: number;   // Unix ms when fetched
  source: 'live' | 'fallback' | 'cache';
}

export interface ConverterState {
  fromCurrency: Currency;
  toCurrency: Currency;
  fromAmount: string;
  toAmount: string;
  rate: number;
  isOffline: boolean;
  lastUpdated: number | null;
}
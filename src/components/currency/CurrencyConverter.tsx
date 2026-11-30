'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/clsx';
import { ArrowRightLeft } from 'lucide-react';
import {
  Pressable,
  MagneticButton,
  ScrambleText,
  CopyButton,
} from '@/components/ui';
import { CurrencyDropdown } from './CurrencyDropdown';
import { QuickAmountChips } from './QuickAmountChips';
import { OfflineBadge } from './OfflineBadge';
import { FoilCard } from '@/components/ui';
import type { Currency, RateResponse, ConverterState } from '@/features/currency/types';
import { convertAmount, getRate } from '@/features/currency/api';
import { parseAmount, formatNumber, formatRate, toInputValue } from '@/features/currency/utils';
import { getAllCurrencies, DEFAULT_FROM, DEFAULT_TO } from '@/features/currency/currencies';
import { loadRates, saveRates, loadSelections, saveSelections, isCacheValid } from '@/features/currency/storage';
import { spring, useReducedMotion, pressScale } from '@/lib/motion';
import { toast } from 'sonner';
import { RefreshCw } from 'lucide-react';

interface CurrencyConverterProps {
  initialRates: RateResponse;
}

export function CurrencyConverter({ initialRates }: CurrencyConverterProps) {
  const reduced = useReducedMotion();
  const [state, setState] = useState<ConverterState>(() => {
    // Initialize from localStorage if available
    const savedSelections = loadSelections();
    const fromCurrency = savedSelections?.fromCode
      ? getAllCurrencies().find((c) => c.code === savedSelections.fromCode) ?? DEFAULT_FROM
      : DEFAULT_FROM;
    const toCurrency = savedSelections?.toCode
      ? getAllCurrencies().find((c) => c.code === savedSelections.toCode) ?? DEFAULT_TO
      : DEFAULT_TO;

    return {
      fromCurrency,
      toCurrency,
      fromAmount: '1',
      toAmount: '',
      rate: 1,
      isOffline: false,
      lastUpdated: initialRates.timestamp,
    };
  });

  const [rates, setRates] = useState<Record<string, number>>(initialRates.rates);
  const [rateSource, setRateSource] = useState<'live' | 'fallback' | 'cache'>(initialRates.source);
  const [mounted, setMounted] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  // Sync rates from server props on mount and persist them for offline use
  useEffect(() => {
    setRates(initialRates.rates);
    setRateSource(initialRates.source);
    setMounted(true);

    // Persist server-provided rates so the converter genuinely works offline.
    if (initialRates.source !== 'cache') {
      saveRates(initialRates);
    }

    // Prefer a valid local cache when the network is unavailable.
    const offline = !navigator.onLine;
    setIsOnline(!offline);
    if (offline && isCacheValid()) {
      const cached = loadRates();
      if (cached) {
        setRates(cached.rates);
        setRateSource('cache');
        setState((s) => ({ ...s, isOffline: true, lastUpdated: cached.timestamp }));
        return;
      }
    }
    if (offline) {
      setState((s) => ({ ...s, isOffline: true }));
    }
  }, [initialRates]);

  // React to connectivity changes after mount.
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setState((s) => ({ ...s, isOffline: false }));
    };
    const handleOffline = () => {
      setIsOnline(false);
      setState((s) => ({ ...s, isOffline: true }));
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Persist selections
  useEffect(() => {
    if (mounted) {
      saveSelections(state.fromCurrency.code, state.toCurrency.code);
    }
  }, [state.fromCurrency.code, state.toCurrency.code, mounted]);

  // Compute conversion
  const toAmount = useMemo(() => {
    const amount = parseAmount(state.fromAmount);
    if (amount === 0) return '0';
    const converted = convertAmount(amount, state.fromCurrency.code, state.toCurrency.code, rates);
    return formatNumber(converted);
  }, [state.fromAmount, state.fromCurrency.code, state.toCurrency.code, rates]);

  const currentRate = useMemo(() => {
    return getRate(state.fromCurrency.code, state.toCurrency.code, rates);
  }, [state.fromCurrency.code, state.toCurrency.code, rates]);

  // Update toAmount display (for ScrambleText)
  useEffect(() => {
    setState((s) => ({ ...s, toAmount, rate: currentRate }));
  }, [toAmount, currentRate]);

  // Quick amount converted values
  const quickConverted = useMemo(() => {
    const result: Record<number, number> = {};
    for (const amount of [1, 5, 10, 25, 50, 100, 500]) {
      result[amount] = convertAmount(amount, state.fromCurrency.code, state.toCurrency.code, rates);
    }
    return result;
  }, [state.fromCurrency.code, state.toCurrency.code, rates]);

  const handleFromAmountChange = useCallback((value: string) => {
    // Keep digits and at most one decimal point. "1.2.3" becomes "1.23",
    // never "12.3" (which the old regex produced).
    const digits = value.replace(/[^\d.]/g, '');
    const firstDot = digits.indexOf('.');
    const cleaned =
      firstDot === -1
        ? digits
        : `${digits.slice(0, firstDot)}.${digits.slice(firstDot + 1).replace(/\./g, '')}`;
    setState((s) => ({ ...s, fromAmount: cleaned }));
  }, []);

  const handleSwap = useCallback(() => {
    setState((s) => {
      // Use the exact converted value rather than the rounded display string,
      // otherwise 100 USD → 91.79 EUR would swap to 91 EUR and lose precision.
      const amount = parseAmount(s.fromAmount);
      const converted = convertAmount(
        amount,
        s.fromCurrency.code,
        s.toCurrency.code,
        rates
      );
      return {
        ...s,
        fromCurrency: s.toCurrency,
        toCurrency: s.fromCurrency,
        fromAmount: toInputValue(converted),
      };
    });
  }, [rates]);

  const handleCopy = useCallback(() => {
    toast.success('Copied to clipboard', {
      description: `${state.toAmount} ${state.toCurrency.code}`,
      duration: 2000,
    });
  }, [state.toAmount, state.toCurrency.code]);

  const handleCopyError = useCallback(() => {
    toast.error('Could not copy', {
      description: 'Your browser blocked clipboard access.',
    });
  }, []);

  const handleQuickSelect = useCallback((amount: number) => {
    setState((s) => ({ ...s, fromAmount: amount.toString() }));
  }, []);

  const handleRetry = useCallback(async () => {
    if (!navigator.onLine) {
      toast.error('You are offline', {
        description: 'Reconnect to fetch the latest rates.',
      });
      return;
    }
    try {
      const response = await fetch('/api/rates');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data: RateResponse = await response.json();
      setRates(data.rates);
      setRateSource(data.source);
      saveRates(data);
      setIsOnline(true);
      setState((s) => ({ ...s, isOffline: false, lastUpdated: data.timestamp }));
      toast.success('Rates updated');
    } catch {
      toast.error('Failed to refresh rates');
    }
  }, []);

  const handleFromCurrencyChange = useCallback((currency: Currency) => {
    setState((s) => ({ ...s, fromCurrency: currency }));
  }, []);

  const handleToCurrencyChange = useCallback((currency: Currency) => {
    setState((s) => ({ ...s, toCurrency: currency }));
  }, []);

  if (!mounted) {
    return (
      <FoilCard className="w-full">
        <div className="space-y-6" aria-busy="true">
          <div className="h-12 bg-zinc-100 rounded-xl animate-pulse" />
          <div className="h-12 bg-zinc-100 rounded-xl animate-pulse" />
          <div className="h-24 bg-zinc-100 rounded-xl animate-pulse" />
          <div className="h-20 bg-zinc-100 rounded-xl animate-pulse" />
        </div>
      </FoilCard>
    );
  }

  return (
    <FoilCard className="w-full max-w-2xl mx-auto" entranceDelay={0.1}>
      <OfflineBadge isOffline={state.isOffline} onRetry={handleRetry} />

      {/* From Currency */}
      <div className="space-y-2">
        <label htmlFor="from-amount" className="sr-only">
          Amount in {state.fromCurrency.code}
        </label>
        <CurrencyDropdown
          label="From currency"
          value={state.fromCurrency}
          onChange={handleFromCurrencyChange}
          currencies={getAllCurrencies()}
        />
      </div>

      {/* Amount Input */}
      <div className="relative">
        <input
          id="from-amount"
          type="text"
          inputMode="decimal"
          value={state.fromAmount}
          onChange={(e) => handleFromAmountChange(e.target.value)}
          className={cn(
            'w-full h-16 pl-12 pr-4 text-right text-3xl sm:text-4xl font-mono tabular-nums',
            'bg-transparent border-0 outline-none placeholder:text-zinc-400',
            'focus:ring-0'
          )}
          placeholder="0"
          aria-label={`Amount in ${state.fromCurrency.code}`}
          autoComplete="off"
        />
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 text-2xl font-medium">
          {state.fromCurrency.symbol}&nbsp;
        </span>
      </div>

      {/* Swap Button */}
      <div className="flex justify-center my-4">
        <MagneticButton
          variant="ghost"
          size="sm"
          onClick={handleSwap}
          aria-label="Swap currencies"
          magneticStrength={0.2}
        >
          <motion.span
            animate={{ rotate: 0 }}
            transition={reduced ? { duration: 0 } : spring.stiff}
            whileTap={{ rotate: 180, scale: pressScale }}
          >
            <ArrowRightLeft className="h-5 w-5 text-zinc-600" />
          </motion.span>
        </MagneticButton>
      </div>

      {/* To Currency */}
      <div className="space-y-2">
        <label htmlFor="to-amount" className="sr-only">
          Amount in {state.toCurrency.code}
        </label>
        <CurrencyDropdown
          label="To currency"
          value={state.toCurrency}
          onChange={handleToCurrencyChange}
          currencies={getAllCurrencies()}
        />
      </div>

      {/* Converted Amount Display */}
      <div className="relative pt-4">
        <div id="to-amount" className="pl-12 pr-4">
          <span
            className="absolute left-4 top-4 text-zinc-400 text-2xl font-medium"
            aria-hidden="true"
          >
            {state.toCurrency.symbol}&nbsp;
          </span>
          <ScrambleText
            value={state.toAmount}
            className="text-3xl sm:text-4xl font-semibold text-zinc-900 text-right"
            duration={1000}
            scrambleDuration={650}
          />
        </div>
        <div className="mt-3 flex items-center justify-end gap-3">
          <span className="text-sm text-zinc-500 tabular-nums font-mono">
            1 {state.fromCurrency.code} = {formatRate(currentRate)} {state.toCurrency.code}
          </span>
          <CopyButton
            value={state.toAmount.replace(/,/g, '')}
            label="Copy"
            onCopied={handleCopy}
            onError={handleCopyError}
          />
        </div>
      </div>

      {/* Rate Source Badge */}
      <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">
        <span>
          Rate: {rateSource === 'live' ? 'Live' : rateSource === 'cache' ? 'Cached' : 'Fallback'} •{' '}
          Updated {state.lastUpdated ? new Date(state.lastUpdated).toLocaleString() : '—'}
        </span>
        {rateSource !== 'live' && isOnline && (
          <Pressable variant="ghost" size="sm" onClick={handleRetry}>
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            Refresh
          </Pressable>
        )}
      </div>

      {/* Quick Amount Reference */}
      <div className="mt-6 pt-6 border-t border-zinc-200/50">
        <p className="mb-3 text-sm font-medium text-zinc-700">Quick reference</p>
        <QuickAmountChips
          amounts={[1, 5, 10, 25, 50, 100, 500]}
          onSelect={handleQuickSelect}
          activeAmount={parseAmount(state.fromAmount)}
          fromCurrencySymbol={state.fromCurrency.symbol}
          toCurrencySymbol={state.toCurrency.symbol}
          convertedAmounts={quickConverted}
        />
      </div>
    </FoilCard>
  );
}
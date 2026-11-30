'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/clsx';
import { Copy, ArrowRightLeft } from 'lucide-react';
import { Pressable, MagneticButton, ScrambleText } from '@/components/ui';
import { CurrencyDropdown } from './CurrencyDropdown';
import { QuickAmountChips } from './QuickAmountChips';
import { OfflineBadge } from './OfflineBadge';
import { FoilCard } from '@/components/ui';
import type { Currency, RateResponse, ConverterState } from '@/features/currency/types';
import { convertAmount, getRate } from '@/features/currency/api';
import { parseAmount, formatNumber } from '@/features/currency/utils';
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

  // Sync rates from server props on mount
  useEffect(() => {
    setRates(initialRates.rates);
    setRateSource(initialRates.source);
    setMounted(true);

    // Check if we should show offline badge
    const offline = !navigator.onLine && isCacheValid();
    if (offline) {
      const cached = loadRates();
      if (cached) {
        setRates(cached.rates);
        setRateSource('cache');
        setState((s) => ({ ...s, isOffline: true, lastUpdated: cached.timestamp }));
      }
    }
  }, [initialRates]);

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
    return formatNumber(converted, state.toCurrency);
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
    // Allow empty, decimals, numbers only
    const cleaned = value.replace(/[^\d.]/g, '').replace(/\.(?=.*\.)/g, '');
    setState((s) => ({ ...s, fromAmount: cleaned }));
  }, []);

  const handleSwap = useCallback(() => {
    setState((s) => ({
      ...s,
      fromCurrency: s.toCurrency,
      toCurrency: s.fromCurrency,
      fromAmount: s.toAmount.replace(/[^\d.]/g, ''),
    }));
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(state.toAmount.replace(/[^\d.]/g, ''));
      toast.success('Copied to clipboard', {
        description: `${state.toAmount} ${state.toCurrency.code}`,
        duration: 2000,
      });
    } catch {
      toast.error('Failed to copy');
    }
  }, [state.toAmount, state.toCurrency.code]);

  const handleQuickSelect = useCallback((amount: number) => {
    setState((s) => ({ ...s, fromAmount: amount.toString() }));
  }, []);

  const handleRetry = useCallback(async () => {
    if (!navigator.onLine) return;
    try {
      const response = await fetch('/api/rates');
      if (response.ok) {
        const data = await response.json();
        setRates(data.rates);
        setRateSource(data.source);
        saveRates(data);
        setState((s) => ({ ...s, isOffline: false, lastUpdated: data.timestamp }));
        toast.success('Rates updated');
      }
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
        <div className="pl-12 pr-4">
          <span className="absolute left-4 top-4 text-zinc-400 text-2xl font-medium">
            {state.toCurrency.symbol}&nbsp;
          </span>
          <ScrambleText
            value={state.toAmount}
            className="text-3xl sm:text-4xl font-semibold text-zinc-900 text-right"
            duration={300}
            scrambleDuration={150}
          />
        </div>
        <div className="mt-3 flex items-center justify-end gap-3">
          <span className="text-sm text-zinc-500 tabular-nums font-mono">
            1 {state.fromCurrency.code} = {formatNumber(currentRate, state.toCurrency)} {state.toCurrency.code}
          </span>
          <MagneticButton
            variant="secondary"
            size="sm"
            onClick={handleCopy}
            aria-label="Copy converted amount"
            magneticStrength={0.15}
          >
            <motion.span
              initial={{ scale: 1 }}
              animate={{ scale: 1 }}
              transition={reduced ? { duration: 0 } : spring.snappy}
            >
              <Copy className="h-4 w-4" />
            </motion.span>
            <span className="hidden sm:inline">Copy</span>
          </MagneticButton>
        </div>
      </div>

      {/* Rate Source Badge */}
      <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">
        <span>
          Rate: {rateSource === 'live' ? 'Live' : rateSource === 'cache' ? 'Cached' : 'Fallback'} •{' '}
          Updated {state.lastUpdated ? new Date(state.lastUpdated).toLocaleString() : '—'}
        </span>
        {rateSource !== 'live' && navigator.onLine && (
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
'use client';

import { motion } from 'motion/react';
import { cn } from '@/lib/clsx';
import { Pressable } from '@/components/ui';
import { spring, useReducedMotion } from '@/lib/motion';
import { QUICK_AMOUNTS } from '@/features/currency/utils';

interface QuickAmountChipsProps {
  amounts: readonly number[];
  onSelect: (amount: number) => void;
  activeAmount?: number;
  fromCurrencySymbol: string;
  toCurrencySymbol: string;
  convertedAmounts: Record<number, number>;
  className?: string;
}

export function QuickAmountChips({
  amounts,
  onSelect,
  activeAmount,
  fromCurrencySymbol,
  toCurrencySymbol,
  convertedAmounts,
  className,
}: QuickAmountChipsProps) {
  const reduced = useReducedMotion();

  const baseTransition = reduced ? { duration: 0 } : spring.stiff;
  const tapTransition = reduced ? { duration: 0 } : spring.snappy;

  return (
    <div className={cn('flex flex-wrap gap-2', className)} role="group" aria-label="Quick amounts">
      {amounts.map((amount, index) => (
        <motion.button
          key={amount}
          className={cn(
            'relative px-3 py-1.5 rounded-xl text-sm font-medium transition-colors',
            'border border-zinc-200 bg-white',
            'hover:bg-zinc-50 active:bg-zinc-100',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500',
            activeAmount === amount && 'bg-emerald-50 border-emerald-200 text-emerald-700'
          )}
          whileTap={{ scale: reduced ? 1 : 0.95, transition: tapTransition }}
          transition={baseTransition}
          onClick={() => onSelect(amount)}
          style={{ animationDelay: reduced ? '0ms' : `${index * 30}ms` }}
          initial={reduced ? {} : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <span className="tabular-nums font-mono">{fromCurrencySymbol}{amount}</span>
          <span className="ml-2 px-2 py-0.5 text-[10px] font-medium text-zinc-500 bg-zinc-100 rounded-full">
            ≈{toCurrencySymbol}{formatQuick(convertedAmounts[amount] ?? 0)}
          </span>
        </motion.button>
      ))}
    </div>
  );
}

function formatQuick(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  if (value >= 1000) return (value / 1000).toFixed(1) + 'k';
  if (value >= 1) return value.toFixed(2);
  if (value >= 0.01) return value.toFixed(4);
  return value.toPrecision(3);
}
'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/clsx';
import { useReducedMotion } from '@/lib/motion';

// Refined easing: gentle acceleration, long smooth middle, soft deceleration
// Cubic-bezier(0.33, 0.66, 0.66, 1) - more linear middle, gentle ends
function easeOutRefined(t: number): number {
  // Blend easeOutCubic (gentle) with linear for a long, constant-feeling middle
  const smooth = 1 - Math.pow(1 - t, 3); // easeOutCubic
  const linear = t;
  // 55% smooth, 45% linear - keeps middle feeling steady but ends soft
  return 0.55 * smooth + 0.45 * linear;
}

function parseNumeric(str: string): number | null {
  const cleaned = str.replace(/[^\d.-]/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function formatNumberWithPrecision(num: number, targetStr: string): string {
  const decimals = targetStr.includes('.') ? targetStr.split('.')[1].length : 0;
  return num.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function ScrambleText({
  value,
  className,
  duration = 1800,
}: ScrambleTextProps) {
  const reduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const prevValueRef = useRef(value);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const animatingRef = useRef(false);

  useEffect(() => {
    if (reduced || value === prevValueRef.current) {
      setDisplayValue(value);
      prevValueRef.current = value;
      return;
    }

    const from = prevValueRef.current;
    const to = value;

    // Always use count-up for numeric values (odometer style)
    const fromNum = parseNumeric(from);
    const toNum = parseNumeric(to);

    if (fromNum !== null && toNum !== null) {
      // Numeric count-up animation
      startRef.current = performance.now();
      animatingRef.current = true;

      const tick = (now: number) => {
        if (!animatingRef.current) return;
        const elapsed = now - startRef.current;
        const progress = Math.min(elapsed / duration, 1);
        const easedProgress = easeOutRefined(progress);
        const current = fromNum + (toNum - fromNum) * easedProgress;
        setDisplayValue(formatNumberWithPrecision(current, to));
        if (progress < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          animatingRef.current = false;
          prevValueRef.current = to;
        }
      };
      rafRef.current = requestAnimationFrame(tick);

      return () => {
        animatingRef.current = false;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
      };
    }

    // Non-numeric fallback: simple cross-fade via direct swap
    // (We don't have non-numeric content in this app, but kept for completeness)
    startRef.current = performance.now();
    animatingRef.current = true;

    const tick = (now: number) => {
      if (!animatingRef.current) return;
      const elapsed = now - startRef.current;
      const progress = Math.min(elapsed / 200, 1); // fast fade
      if (progress >= 1) {
        setDisplayValue(to);
        animatingRef.current = false;
        prevValueRef.current = to;
      } else if (progress > 0.5) {
        setDisplayValue(to);
      }
      if (animatingRef.current) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      animatingRef.current = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [value, duration, reduced]);

  return (
    <span className={cn('tabular-nums font-mono inline-block', className)}>
      {displayValue}
    </span>
  );
}

interface ScrambleTextProps {
  value: string;
  className?: string;
  duration?: number; // total ms for count-up
}
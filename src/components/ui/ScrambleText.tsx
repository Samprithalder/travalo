'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/clsx';
import { useReducedMotion } from '@/lib/motion';
import { renderScrambleFrame } from './scramble';

interface ScrambleTextProps {
  value: string;
  className?: string;
  duration?: number; // ms, default 700
  scrambleDuration?: number; // ms, default 180
}

export function ScrambleText({
  value,
  className,
  duration = 700,
  scrambleDuration = 180,
}: ScrambleTextProps) {
  const reduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const [minLength, setMinLength] = useState(value.length);
  const displayValueRef = useRef(value);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    const from = displayValueRef.current;

    if (reduced || from === value || duration <= 0) {
      displayValueRef.current = value;
      setDisplayValue(value);
      setMinLength(value.length);
      return;
    }

    setMinLength(Math.max(from.length, value.length));
    let startedAt: number | null = null;

    const renderFrame = (now: number) => {
      if (startedAt === null) startedAt = now;
      const elapsed = now - startedAt;
      const nextValue = renderScrambleFrame({
        from,
        to: value,
        elapsed,
        duration,
        scrambleDuration,
      });

      displayValueRef.current = nextValue;
      setDisplayValue(nextValue);

      if (elapsed < duration) {
        frameRef.current = requestAnimationFrame(renderFrame);
      } else {
        frameRef.current = null;
      }
    };

    frameRef.current = requestAnimationFrame(renderFrame);

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
  }, [value, duration, scrambleDuration, reduced]);

  return (
    <span
      className={cn('inline-block text-right tabular-nums font-mono', className)}
      style={{ minWidth: `${minLength}ch` }}
    >
      {displayValue}
    </span>
  );
}

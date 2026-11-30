'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/clsx';
import { spring } from '@/lib/motion';
import { useReducedMotion } from '@/lib/motion';

const CHARS = '0123456789.,';

interface ScrambleTextProps {
  value: string;
  className?: string;
  duration?: number; // ms, default 300
  scrambleDuration?: number; // ms, default 150
}

export function ScrambleText({ value, className, duration = 300, scrambleDuration = 150 }: ScrambleTextProps) {
  const reduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const prevValueRef = useRef(value);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (reduced || value === prevValueRef.current) {
      setDisplayValue(value);
      prevValueRef.current = value;
      return;
    }

    const from = prevValueRef.current;
    const to = value;
    const maxLen = Math.max(from.length, to.length);
    let elapsed = 0;
    const frameTime = 16; // ~60fps

    const animate = () => {
      elapsed += frameTime;
      const progress = Math.min(elapsed / duration, 1);
      const scrambleProgress = Math.min(elapsed / scrambleDuration, 1);

      let result = '';
      for (let i = 0; i < maxLen; i++) {
        const fromChar = from[i] ?? '';
        const toChar = to[i] ?? '';

        if (progress >= 1) {
          result += toChar;
        } else if (scrambleProgress >= 1) {
          // Transition phase: interpolate between from and to
          const t = (progress - scrambleProgress / (duration / scrambleDuration)) / (1 - scrambleProgress / (duration / scrambleDuration));
          result += t > 0.5 ? toChar : fromChar;
        } else {
          // Scramble phase: random chars
          result += CHARS[Math.floor(Math.random() * CHARS.length)];
        }
      }

      setDisplayValue(result);

      if (progress < 1) {
        timeoutRef.current = setTimeout(animate, frameTime);
      } else {
        prevValueRef.current = to;
      }
    };

    animate();

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [value, duration, scrambleDuration, reduced]);

  return (
    <motion.span
      className={cn('tabular-nums font-mono inline-block', className)}
      animate={reduced ? undefined : { opacity: [0, 1] }}
      transition={spring.soft}
    >
      {displayValue}
    </motion.span>
  );
}
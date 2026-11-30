'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Copy, Check, Loader2, RotateCcw } from 'lucide-react';
import {
  defineVoiceAction,
  voiceControlAttributes,
} from '@dqnamo/voicecontrol';
import { cn } from '@/lib/clsx';
import { spring, useReducedMotion, pressScale } from '@/lib/motion';

type CopyStatus = 'idle' | 'copying' | 'copied' | 'error';

interface CopyButtonProps {
  /** Text to place on the clipboard. */
  value: string;
  /** Accessible label while idle. */
  label?: string;
  className?: string;
  onCopied?: () => void;
  onError?: () => void;
}

const STATUS_CONTENT = {
  idle: {
    icon: <Copy className="h-4 w-4" strokeWidth={2} />,
    text: 'Copy',
  },
  copying: {
    icon: <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />,
    text: 'Copying',
  },
  copied: {
    icon: (
      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white">
        <Check className="h-3 w-3" strokeWidth={3} />
      </span>
    ),
    text: 'Copied',
  },
  error: {
    icon: <RotateCcw className="h-4 w-4" strokeWidth={2} />,
    text: 'Retry',
  },
} as const;

export function CopyButton({
  value,
  label = 'Copy',
  className,
  onCopied,
  onError,
}: CopyButtonProps) {
  const reduced = useReducedMotion();
  const [status, setStatus] = useState<CopyStatus>('idle');
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearReset = useCallback(() => {
    if (resetTimer.current) {
      clearTimeout(resetTimer.current);
      resetTimer.current = null;
    }
  }, []);

  const copy = useCallback(async () => {
    clearReset();
    setStatus('copying');
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(value);
      setStatus('copied');
      onCopied?.();
    } catch {
      setStatus('error');
      onError?.();
    } finally {
      resetTimer.current = setTimeout(() => setStatus('idle'), 1800);
    }
  }, [value, onCopied, onError, clearReset]);

  useEffect(() => clearReset, [clearReset]);

  // Voice-control action powered by @dqnamo/voicecontrol.
  const voiceAction = useMemo(
    () =>
      defineVoiceAction({
        id: 'travalo.copy-result',
        description: 'Copy the converted amount to the clipboard',
        execute: () => copy(),
      }),
    [copy]
  );

  const voiceAttributes = useMemo(
    () => voiceControlAttributes(voiceAction),
    [voiceAction]
  );

  const isBusy = status === 'copying';
  const isCopied = status === 'copied';
  const isError = status === 'error';
  const content = STATUS_CONTENT[status];

  // One-shot feedback: a soft pop on success, a small shake on failure.
  const feedbackAnimation = isError
    ? { x: [0, -3, 3, -2, 2, 0], scale: 1 }
    : isCopied
    ? { x: 0, scale: [1, 1.06, 1] }
    : { x: 0, scale: 1 };

  return (
    <motion.button
      type="button"
      {...voiceAttributes}
      onClick={copy}
      disabled={isBusy}
      aria-label={isCopied ? 'Copied to clipboard' : label}
      aria-live="polite"
      className={cn(
        'relative inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium',
        'transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2',
        'focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-wait',
        'sm:min-w-[110px]',
        isCopied
          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
          : isError
          ? 'border-red-200 bg-red-50 text-red-700'
          : 'border-zinc-200 bg-zinc-100 text-zinc-900 hover:bg-zinc-200 active:bg-zinc-300',
        className
      )}
      animate={reduced ? undefined : feedbackAnimation}
      whileTap={reduced || isBusy ? undefined : { scale: pressScale }}
      transition={
        reduced
          ? { duration: 0 }
          : isCopied || isError
          ? { duration: 0.35, ease: 'easeOut' }
          : spring.stiff
      }
    >
      {/* Success ring pulse */}
      <AnimatePresence>
        {isCopied && (
          <motion.span
            key="success-ring"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-xl border-2 border-emerald-400/50"
            initial={{ opacity: 0.65, scale: 0.94 }}
            animate={{ opacity: 0, scale: 1.18 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
          />
        )}
      </AnimatePresence>

      {/* Icon morph */}
      <span className="relative flex h-4 w-4 items-center justify-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={status}
            className="absolute inset-0 flex items-center justify-center"
            initial={reduced ? false : { opacity: 0, scale: 0.4, rotate: -40 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={
              reduced
                ? undefined
                : { opacity: 0, scale: 0.4, rotate: 40 }
            }
            transition={reduced ? { duration: 0 } : spring.snappy}
          >
            {content.icon}
          </motion.span>
        </AnimatePresence>
      </span>

      {/* Label slide */}
      <span className="relative hidden h-5 w-16 overflow-hidden text-center sm:block">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={status}
            className="absolute inset-0 flex items-center justify-center whitespace-nowrap"
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -12 }}
            transition={reduced ? { duration: 0 } : spring.snappy}
          >
            {content.text}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.button>
  );
}

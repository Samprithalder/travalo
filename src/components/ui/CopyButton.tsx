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

  const content = {
    idle: { icon: <Copy className="h-4 w-4" />, text: label },
    copying: { icon: <Loader2 className="h-4 w-4 animate-spin" />, text: 'Copying…' },
    copied: { icon: <Check className="h-4 w-4" />, text: 'Copied' },
    error: { icon: <RotateCcw className="h-4 w-4" />, text: 'Try again' },
  }[status];

  return (
    <motion.button
      type="button"
      {...voiceAttributes}
      onClick={copy}
      disabled={isBusy}
      aria-label={isCopied ? 'Copied to clipboard' : label}
      aria-live="polite"
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium',
        'transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2',
        'focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-wait',
        isCopied
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : isError
          ? 'border-red-200 bg-red-50 text-red-700'
          : 'border-zinc-200 bg-zinc-100 text-zinc-900 hover:bg-zinc-200 active:bg-zinc-300',
        className
      )}
      whileTap={reduced || isBusy ? undefined : { scale: pressScale }}
      transition={reduced ? { duration: 0 } : spring.stiff}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={status}
          className="inline-flex items-center gap-1.5"
          initial={reduced ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -4 }}
          transition={reduced ? { duration: 0 } : spring.snappy}
        >
          {content.icon}
          <span className="hidden sm:inline">{content.text}</span>
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

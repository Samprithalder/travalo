'use client';

import { motion } from 'motion/react';
import { cn } from '@/lib/clsx';
import { WifiOff, RefreshCw } from 'lucide-react';
import { spring, useReducedMotion } from '@/lib/motion';

interface OfflineBadgeProps {
  isOffline: boolean;
  onRetry?: () => void;
  className?: string;
}

export function OfflineBadge({ isOffline, onRetry, className }: OfflineBadgeProps) {
  const reduced = useReducedMotion();

  if (!isOffline) return null;

  return (
    <motion.div
      initial={reduced ? {} : { opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : spring.soft}
      className={cn(
        'fixed bottom-4 right-4 z-50 flex items-center gap-2 px-3 py-2 rounded-xl',
        'bg-zinc-900 text-white text-sm font-medium shadow-lg',
        'border border-zinc-700',
        className
      )}
      role="status"
      aria-live="polite"
    >
      <WifiOff className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
      <span>Offline — using cached rates</span>
      {onRetry && (
        <button
          onClick={onRetry}
          className="ml-1 px-2 py-1 text-xs font-medium text-zinc-900 bg-emerald-400 rounded-lg hover:bg-emerald-300 transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5 inline-block mr-1" />
          Retry
        </button>
      )}
    </motion.div>
  );
}
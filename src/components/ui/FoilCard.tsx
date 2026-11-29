'use client';

import { motion } from 'motion/react';
import { cn } from '@/lib/clsx';
import { spring } from '@/lib/motion';
import { useReducedMotion } from '@/lib/motion';

interface FoilCardProps {
  children: React.ReactNode;
  className?: string;
  hoverShimmer?: boolean;
  entranceDelay?: number;
}

export function FoilCard({
  children,
  className,
  hoverShimmer = true,
  entranceDelay = 0,
}: FoilCardProps) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      className={cn(
        'relative rounded-2xl bg-white border border-zinc-200/80',
        'shadow-[0_1px_3px_0_rgb(0_0_0/0.05),0_1px_2px_-1px_rgb(0_0_0/0.03)]',
        'foil-shimmer',
        className
      )}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : { ...spring.stiff, delay: entranceDelay }}
    >
      {hoverShimmer && !reduced && (
        <motion.div
          className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: entranceDelay + 0.2 }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full" />
        </motion.div>
      )}
      <div className="relative z-10 p-6 sm:p-8">{children}</div>
    </motion.div>
  );
}
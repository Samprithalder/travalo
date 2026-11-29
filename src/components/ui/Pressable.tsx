'use client';

import { motion, type HTMLMotionProps } from 'motion/react';
import { cn } from '@/lib/clsx';
import { spring, pressScale } from '@/lib/motion';

interface PressableProps extends Omit<HTMLMotionProps<'button'>, 'onClick'> {
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export function Pressable({
  children,
  className,
  onClick,
  variant = 'primary',
  size = 'md',
  ...props
}: PressableProps) {
  const baseStyles = cn(
    'inline-flex items-center justify-center font-medium rounded-xl',
    'transition-colors duration-150',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    {
      'bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800': variant === 'primary',
      'bg-zinc-100 text-zinc-900 hover:bg-zinc-200 active:bg-zinc-300 border border-zinc-200': variant === 'secondary',
      'bg-transparent text-zinc-700 hover:bg-zinc-100 active:bg-zinc-200': variant === 'ghost',
      'px-3 py-1.5 text-sm gap-1.5': size === 'sm',
      'px-4 py-2 text-base gap-2': size === 'md',
      'px-6 py-3 text-lg gap-2.5': size === 'lg',
    },
    className
  );

  return (
    <motion.button
      className={baseStyles}
      whileTap={{ scale: pressScale }}
      transition={spring.stiff}
      onClick={onClick}
      {...props}
    >
      {children}
    </motion.button>
  );
}
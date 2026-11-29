'use client';

import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { cn } from '@/lib/clsx';
import { Pressable } from './Pressable';
import { spring } from '@/lib/motion';

interface MagneticButtonProps extends Omit<React.ComponentProps<typeof Pressable>, 'children'> {
  children: React.ReactNode;
  icon?: React.ReactNode;
  magneticStrength?: number; // 0-1, default 0.3
}

export function MagneticButton({
  children,
  icon,
  magneticStrength = 0.3,
  className,
  ...props
}: MagneticButtonProps) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 400, damping: 30 });
  const springY = useSpring(y, { stiffness: 400, damping: 30 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    x.set((e.clientX - centerX) * magneticStrength);
    y.set((e.clientY - centerY) * magneticStrength);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const transformX = useTransform(springX, (v) => `${v}px`);
  const transformY = useTransform(springY, (v) => `${v}px`);

  return (
    <Pressable
      className={cn('magnetic-glow relative overflow-hidden', className)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      {...props}
    >
      <motion.span
        style={{ x: transformX, y: transformY }}
        className="inline-flex items-center gap-2"
      >
        {icon && <span className="flex-shrink-0">{icon}</span>}
        {children}
      </motion.span>
    </Pressable>
  );
}
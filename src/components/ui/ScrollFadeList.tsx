'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import { motion, useScroll, useTransform, useMotionValueEvent, useMotionValue } from 'motion/react';
import { cn } from '@/lib/clsx';
import { useReducedMotion } from '@/lib/motion';

interface ScrollFadeListProps<T> {
  items: T[];
  renderItem: (item: T, index: number, isSelected: boolean) => React.ReactNode;
  selectedIndex: number;
  onSelect: (index: number) => void;
  className?: string;
  itemHeight?: number;
  visibleCount?: number;
  fadeStrength?: number;
}

export function ScrollFadeList<T>({
  items,
  renderItem,
  selectedIndex,
  onSelect,
  className,
  itemHeight = 56,
  visibleCount = 6,
  fadeStrength = 0.8,
}: ScrollFadeListProps<T>) {
  const reduced = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const [containerHeight, setContainerHeight] = useState(0);
  
  // Track scroll position for fade effects
  const scrollY = useMotionValue(0);
  const scrollYProgress = useMotionValue(0);
  
  useMotionValueEvent(scrollY, 'change', (latest) => {
    if (containerHeight > 0) {
      const maxScroll = items.length * itemHeight - containerHeight;
      scrollYProgress.set(Math.max(0, Math.min(1, latest / Math.max(1, maxScroll))));
    }
  });

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    scrollY.set(e.currentTarget.scrollTop);
  }, [scrollY]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    setContainerHeight(el.clientHeight);
    const ro = new ResizeObserver(() => setContainerHeight(el.clientHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const totalHeight = items.length * itemHeight;
  const maxScroll = Math.max(0, totalHeight - containerHeight);

  // Calculate which items are visible
  const startIndex = Math.max(0, Math.floor(scrollY.get() / itemHeight) - 1);
  const endIndex = Math.min(items.length, startIndex + visibleCount + 3);

  // Fade masks at top and bottom - always define styles to avoid type issues
  const topFadeStyle: React.CSSProperties = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '40px',
    background: 'linear-gradient(to bottom, white, transparent)',
    pointerEvents: 'none',
    zIndex: 10,
    opacity: reduced ? 0 : (scrollYProgress.get() > 0.02 ? 1 : 0),
  };

  const bottomFadeStyle: React.CSSProperties = {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '40px',
    background: 'linear-gradient(to top, white, transparent)',
    pointerEvents: 'none',
    zIndex: 10,
    opacity: reduced ? 0 : (scrollYProgress.get() < 0.98 ? 1 : 0),
  };

  // Item styles with fade based on distance from center
  const getItemStyle = (index: number) => {
    const itemCenter = index * itemHeight + itemHeight / 2;
    const viewportCenter = scrollY.get() + containerHeight / 2;
    const distance = Math.abs(itemCenter - viewportCenter);
    const maxDistance = containerHeight / 2;
    
    if (reduced || distance <= maxDistance * 0.8) {
      return { opacity: 1, transform: 'none' };
    }
    
    const progress = Math.min(1, (distance - maxDistance * 0.8) / (maxDistance * 0.2));
    const opacity = 1 - progress * fadeStrength;
    const translateY = progress * 8 * Math.sign(itemCenter - viewportCenter);
    
    return {
      opacity: Math.max(0.15, opacity),
      transform: `translateY(${translateY}px) scale(${1 - progress * 0.05})`,
    };
  };

  const itemTransition = reduced ? { duration: 0 } : { duration: 0.15, ease: [0.4, 0, 0.2, 1] };

  return (
    <div className={cn('relative overflow-hidden rounded-xl border border-zinc-200 bg-white', className)}>
      <div
        ref={listRef}
        onScroll={handleScroll}
        className="max-h-[336px] overflow-y-auto scrollbar-hide"
        style={{ scrollBehavior: reduced ? 'auto' : 'smooth' }}
        role="listbox"
        aria-label="Currency options"
      >
        <div style={{ height: totalHeight, position: 'relative' }}>
          {items.slice(startIndex, endIndex).map((item, relativeIndex) => {
            const absoluteIndex = startIndex + relativeIndex;
            const isSelected = absoluteIndex === selectedIndex;
            const style = getItemStyle(absoluteIndex);
            
            // Use a plain div with manual animation via style instead of motion.div
            // to avoid MotionStyle type issues
            return (
              <div
                key={absoluteIndex}
                style={{
                  ...style,
                  position: 'absolute',
                  top: absoluteIndex * itemHeight,
                  left: 0,
                  right: 0,
                  height: itemHeight,
                  transition: reduced ? 'none' : 'opacity 0.15s cubic-bezier(0.4, 0, 0.2, 1), transform 0.15s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
                role="option"
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => onSelect(absoluteIndex)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(absoluteIndex);
                  }
                }}
              >
                {renderItem(item, absoluteIndex, isSelected)}
              </div>
            );
          })}
        </div>
      </div>
      
      {/* Top fade mask */}
      <div style={topFadeStyle} aria-hidden="true" />
      
      {/* Bottom fade mask */}
      <div style={bottomFadeStyle} aria-hidden="true" />
    </div>
  );
}
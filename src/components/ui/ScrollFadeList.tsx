'use client';

import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { cn } from '@/lib/clsx';
import { useReducedMotion } from '@/lib/motion';

interface ScrollFadeListProps<T> {
  items: T[];
  renderItem: (item: T, index: number, isSelected: boolean) => React.ReactNode;
  selectedIndex: number;
  onSelect: (index: number) => void;
  className?: string;
  itemHeight?: number;
}

export function ScrollFadeList<T>({
  items,
  renderItem,
  selectedIndex,
  onSelect,
  className,
  itemHeight = 56,
}: ScrollFadeListProps<T>) {
  const reduced = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const [containerHeight, setContainerHeight] = useState(0);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    setContainerHeight(el.clientHeight);
    const ro = new ResizeObserver(() => setContainerHeight(el.clientHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const totalHeight = items.length * itemHeight;

  const renderItems = useMemo(() => 
    items.map((item, index) => {
      const isSelected = index === selectedIndex;
      return (
        <div
          key={index}
          style={{
            position: 'absolute',
            top: index * itemHeight,
            left: 0,
            right: 0,
            height: itemHeight,
            transition: reduced ? 'none' : 'background-color 0.1s ease',
          }}
          role="option"
          aria-selected={isSelected}
          tabIndex={isSelected ? 0 : -1}
          onClick={() => onSelect(index)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect(index);
            }
          }}
        >
          {renderItem(item, index, isSelected)}
        </div>
      );
    }),
    [items, selectedIndex, itemHeight, reduced, onSelect]
  );

  return (
    <div className={cn('relative overflow-hidden rounded-xl border border-zinc-200 bg-white', className)}>
      <div
        ref={listRef}
        className="max-h-[336px] overflow-y-auto scrollbar-hide"
        style={{ scrollBehavior: reduced ? 'auto' : 'smooth' }}
        role="listbox"
        aria-label="Currency options"
      >
        <div style={{ height: totalHeight, position: 'relative' }}>
          {renderItems}
        </div>
      </div>
    </div>
  );
}
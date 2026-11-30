'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/clsx';
import { useReducedMotion } from '@/lib/motion';

interface ScrollFadeListProps<T> {
  items: T[];
  renderItem: (item: T, index: number, isSelected: boolean) => React.ReactNode;
  selectedIndex: number;
  onSelect: (index: number) => void;
  onHover?: (index: number) => void;
  className?: string;
}

/** Plain, scrollable option list. No fade/opacity masking. */
export function ScrollFadeList<T>({
  items,
  renderItem,
  selectedIndex,
  onSelect,
  onHover,
  className,
}: ScrollFadeListProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  // Keep the keyboard-highlighted option visible.
  useEffect(() => {
    if (selectedIndex < 0) return;
    const container = listRef.current;
    if (!container) return;
    const option = container.querySelector<HTMLElement>(
      `[data-option-index="${selectedIndex}"]`
    );
    option?.scrollIntoView({
      block: 'nearest',
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, [selectedIndex, reduced]);

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border border-zinc-200 bg-white',
        className
      )}
    >
      <div
        ref={listRef}
        className="max-h-[336px] overflow-y-auto scrollbar-hide overscroll-contain py-1"
        role="listbox"
        aria-label="Currency options"
      >
        {items.map((item, index) => {
          const isSelected = index === selectedIndex;
          return (
            <div
              key={index}
              data-option-index={index}
              role="option"
              aria-selected={isSelected}
              tabIndex={-1}
              onClick={() => onSelect(index)}
              onMouseEnter={() => onHover?.(index)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(index);
                }
              }}
              className={cn(
                'cursor-pointer transition-colors duration-100',
                isSelected && 'bg-emerald-50'
              )}
            >
              {renderItem(item, index, isSelected)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

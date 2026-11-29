'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/clsx';
import { Pressable } from '@/components/ui';
import { ChevronDown, Search, Check } from 'lucide-react';
import type { Currency } from '@/features/currency/types';
import { spring } from '@/lib/motion';
import { useReducedMotion } from '@/lib/motion';

interface CurrencyDropdownProps {
  label: string;
  value: Currency;
  onChange: (currency: Currency) => void;
  currencies: Currency[];
  placeholder?: string;
  disabled?: boolean;
}

export function CurrencyDropdown({
  label,
  value,
  onChange,
  currencies,
  placeholder = 'Select currency',
  disabled = false,
}: CurrencyDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const filtered = currencies.filter(
    (c) =>
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      c.name.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearch('');
        setHighlightedIndex(-1);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex((i) => Math.min(i + 1, filtered.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((i) => Math.max(i - 1, -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0) onChange(filtered[highlightedIndex]);
        setIsOpen(false);
        setSearch('');
        setHighlightedIndex(-1);
        break;
      case 'Escape':
        setIsOpen(false);
        setSearch('');
        setHighlightedIndex(-1);
        break;
    }
  };

  const handleSelect = (currency: Currency) => {
    onChange(currency);
    setIsOpen(false);
    setSearch('');
    setHighlightedIndex(-1);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <Pressable
        variant="secondary"
        size="md"
        className={cn('w-full justify-between', 'h-12 px-4', disabled && 'opacity-50')}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={label}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-2xl" role="img" aria-label={value.code}>
            {value.flag}
          </span>
          <div className="flex-1 min-w-0 text-left">
            <p className="text-sm font-medium text-zinc-900 truncate">{value.code}</p>
            <p className="text-xs text-zinc-500 truncate">{value.name}</p>
          </div>
          <motion.span
            className="flex-shrink-0 text-zinc-400"
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={reduced ? { duration: 0 } : spring.stiff}
          >
            <ChevronDown className="h-5 w-5" />
          </motion.span>
        </div>
      </Pressable>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={reduced ? { duration: 0 } : spring.medium}
            className="absolute z-50 mt-2 w-full max-h-96 rounded-xl border border-zinc-200 bg-white shadow-elevated overflow-hidden"
            role="listbox"
            aria-label={label}
          >
            {/* Search input */}
            <div className="p-3 border-b border-zinc-200">
              <label htmlFor="currency-search" className="sr-only">
                Search currencies
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  id="currency-search"
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setHighlightedIndex(-1);
                  }}
                  placeholder={placeholder}
                  className="w-full pl-10 pr-4 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  autoFocus
                />
              </div>
            </div>

            {/* Currency list */}
            <ul className="max-h-[400px] overflow-y-auto" role="listbox">
              {filtered.length === 0 ? (
                <li className="px-4 py-6 text-center text-sm text-zinc-500">No currencies found</li>
              ) : (
                filtered.map((currency, index) => (
                  <li key={currency.code}>
                    <Pressable
                      variant="ghost"
                      size="md"
                      className={cn(
                        'w-full justify-start px-4 py-3 gap-3',
                        index === highlightedIndex && 'bg-emerald-50'
                      )}
                      onClick={() => handleSelect(currency)}
                      onMouseEnter={() => setHighlightedIndex(index)}
                      role="option"
                      aria-selected={currency.code === value.code}
                    >
                      <span className="text-2xl" role="img" aria-label={currency.code}>
                        {currency.flag}
                      </span>
                      <div className="flex-1 min-w-0 text-left">
                        <p className="font-medium text-zinc-900 truncate">{currency.code}</p>
                        <p className="text-sm text-zinc-500 truncate">{currency.name}</p>
                      </div>
                      {currency.code === value.code && (
                        <Check className="h-5 w-5 text-emerald-600 flex-shrink-0" />
                      )}
                    </Pressable>
                  </li>
                ))
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
'use client';

import { useState, useRef, useEffect, useMemo, useCallback, useId } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/clsx';
import { Pressable } from '@/components/ui';
import { ScrollFadeList } from '@/components/ui';
import { ChevronDown, Search, Check, X } from 'lucide-react';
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
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const reduced = useReducedMotion();

  const filtered = useMemo(() => 
    currencies.filter(
      (c) =>
        c.code.toLowerCase().includes(search.toLowerCase()) ||
        c.name.toLowerCase().includes(search.toLowerCase())
    ),
    [currencies, search]
  );

  // Find selected index in filtered array
  const selectedFilteredIndex = useMemo(() => 
    filtered.findIndex((c) => c.code === value.code),
    [filtered, value.code]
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

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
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
      case 'Enter': {
        e.preventDefault();
        const option = highlightedIndex >= 0 ? filtered[highlightedIndex] : undefined;
        if (option) {
          onChange(option);
          setIsOpen(false);
          setSearch('');
          setHighlightedIndex(-1);
        }
        break;
      }
      case 'Escape':
        setIsOpen(false);
        setSearch('');
        setHighlightedIndex(-1);
        break;
    }
  }, [isOpen, filtered, onChange, highlightedIndex]);

  const handleSelect = useCallback((currency: Currency) => {
    onChange(currency);
    setIsOpen(false);
    setSearch('');
    setHighlightedIndex(-1);
  }, [onChange]);

  // When the list opens, start the keyboard cursor on the selected item.
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setHighlightedIndex(selectedFilteredIndex);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, selectedFilteredIndex]);

  // Focus search input when opened
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const renderItem = useCallback((currency: Currency) => (
    <div className="flex w-full items-center gap-3 px-4 py-3 text-left">
      <span className="text-2xl opacity-90" role="img" aria-label={currency.code}>
        {currency.flag}
      </span>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-zinc-900 truncate">{currency.code}</p>
        <p className="text-sm text-zinc-600 truncate">{currency.name}</p>
      </div>
      {currency.code === value.code && (
        <Check className="h-5 w-5 text-emerald-600 flex-shrink-0" />
      )}
    </div>
  ), [value.code]);

  return (
    <div className="relative" ref={dropdownRef}>
      <Pressable
        variant="secondary"
        size="md"
        className={cn('w-full justify-between', 'h-12 pl-4 pr-3', disabled && 'opacity-50')}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={label}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="text-2xl opacity-90" role="img" aria-label={value.code}>
            {value.flag}
          </span>
          <div className="min-w-0 flex-1 text-left">
            <p className="text-sm font-medium text-zinc-900 truncate">{value.code}</p>
            <p className="text-xs text-zinc-600 truncate">{value.name}</p>
          </div>
        </div>
        <motion.span
          className="ml-2 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-zinc-500"
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={reduced ? { duration: 0 } : spring.stiff}
        >
          <ChevronDown className="h-5 w-5" />
        </motion.span>
      </Pressable>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={reduced ? { duration: 0 } : spring.medium}
            className="absolute z-50 mt-2 w-full max-h-[380px] rounded-xl border border-zinc-200 bg-white shadow-elevated overflow-hidden"
          >
            {/* Search input */}
            <div className="p-3 border-b border-zinc-200">
              <label htmlFor={searchId} className="sr-only">
                Search currencies
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  ref={searchInputRef}
                  id={searchId}
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setHighlightedIndex(-1);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={placeholder}
                  className="w-full pl-10 pr-4 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  autoComplete="off"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setHighlightedIndex(-1);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-600 rounded transition-colors"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Currency list with ScrollFadeList */}
            {filtered.length === 0 ? (
              <div className="px-4 py-6 text-center text-sm text-zinc-500">
                No currencies found
              </div>
            ) : (
              <ScrollFadeList
                items={filtered}
                renderItem={renderItem}
                selectedIndex={
                  highlightedIndex >= 0 && highlightedIndex < filtered.length
                    ? highlightedIndex
                    : -1
                }
                onSelect={(index) => handleSelect(filtered[index])}
                onHover={setHighlightedIndex}
                className="max-h-[336px]"
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
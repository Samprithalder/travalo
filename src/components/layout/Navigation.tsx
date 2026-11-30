'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { navigation, type NavItem } from '@/config/navigation';
import { cn } from '@/lib/clsx';

export function Navigation() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // On the home page, the logo should glide back to the top instead of
  // triggering a navigation that snaps the scroll position instantly.
  const handleHomeClick = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      setOpen(false);
      if (pathname === '/') {
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [pathname]
  );

  const isItemActive = useCallback(
    (item: NavItem) =>
      item.href === '/'
        ? pathname === '/'
        : pathname === item.href || pathname.startsWith(`${item.href}/`),
    [pathname]
  );

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200/80 bg-white/80 backdrop-blur-sm">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2"
            aria-label="Travalo home"
            onClick={handleHomeClick}
          >
            <span className="text-xl font-display font-bold text-zinc-900 tracking-tight">Travalo</span>
            <span className="hidden sm:inline-block text-xs font-medium text-emerald-600 uppercase tracking-wider">
              Currency
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex md:items-center md:gap-6">
            {navigation.map((item: NavItem) =>
              item.soon ? (
                <span
                  key={item.href}
                  aria-disabled="true"
                  className="text-sm font-medium text-zinc-400 cursor-default"
                >
                  <span className="flex items-center gap-1.5">
                    {item.label}
                    <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 bg-zinc-100 rounded-full">
                      Soon
                    </span>
                  </span>
                </span>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'text-sm font-medium transition-colors duration-150',
                    isItemActive(item)
                      ? 'text-emerald-600'
                      : 'text-zinc-600 hover:text-zinc-900'
                  )}
                  aria-current={isItemActive(item) ? 'page' : undefined}
                  onClick={item.href === '/' ? handleHomeClick : undefined}
                >
                  <span className="flex items-center gap-1.5">{item.label}</span>
                </Link>
              )
            )}
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            className="md:hidden p-2 rounded-lg text-zinc-600 hover:bg-zinc-100"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen((value) => !value)}
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              {open ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile nav */}
        {open && (
          <div id="mobile-navigation" className="md:hidden border-t border-zinc-200 py-3">
            <ul className="space-y-1">
              {navigation.map((item: NavItem) => (
                <li key={item.href}>
                  {item.soon ? (
                    <span className="flex items-center justify-between px-3 py-2 text-sm font-medium text-zinc-400">
                      {item.label}
                      <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 bg-zinc-100 rounded-full">
                        Soon
                      </span>
                    </span>
                  ) : (
                    <Link
                      href={item.href}
                      onClick={item.href === '/' ? handleHomeClick : () => setOpen(false)}
                      className={cn(
                        'flex items-center px-3 py-2 rounded-lg text-sm font-medium',
                        isItemActive(item)
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'text-zinc-700 hover:bg-zinc-100'
                      )}
                      aria-current={isItemActive(item) ? 'page' : undefined}
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </nav>
    </header>
  );
}

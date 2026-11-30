import Link from 'next/link';
import { navigation, type NavItem } from '@/config/navigation';
import { cn } from '@/lib/clsx';

export function Navigation() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200/80 bg-white/80 backdrop-blur-sm">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2" aria-label="Travalo home">
            <span className="text-xl font-display font-bold text-zinc-900 tracking-tight">Travalo</span>
            <span className="hidden sm:inline-block text-xs font-medium text-emerald-600 uppercase tracking-wider">
              Currency
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex md:items-center md:gap-6">
            {navigation.map((item: NavItem) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'text-sm font-medium transition-colors duration-150',
                  item.active
                    ? 'text-emerald-600'
                    : item.soon
                    ? 'text-zinc-400 cursor-default'
                    : 'text-zinc-600 hover:text-zinc-900'
                )}
                aria-current={item.active ? 'page' : undefined}
                style={item.soon ? { pointerEvents: 'none' } : undefined}
              >
                <span className="flex items-center gap-1.5">
                  {item.label}
                  {item.soon && (
                    <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 bg-zinc-100 rounded-full">
                      Soon
                    </span>
                  )}
                </span>
              </Link>
            ))}
          </div>

          {/* Mobile menu button */}
          <button
            className="md:hidden p-2 rounded-lg text-zinc-600 hover:bg-zinc-100"
            aria-label="Open menu"
            aria-expanded="false"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </nav>
    </header>
  );
}
# Travalo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Travalo — a production-ready, ultra-fast currency converter with WebGPU background, Emil Kowalski motion craft, offline resilience, and zero-config Vercel deployment.

**Architecture:** Next.js 15 App Router with RSC-by-default. Server fetches rates at build/revalidate time → passes to a single `"use client"` converter component. `vgpu` canvas mounted behind the card via separate client component. React Bits / dqnamo primitives inlined in `src/components/ui/`. Feature directories for currency logic. `vercel.ts` for platform config.

**Tech Stack:** Next.js 15, React 19, TypeScript strict, Tailwind CSS v4, Framer Motion (`motion`), `sonner`, `vgpu`, `lucide-react`, `clsx` + `tailwind-merge`, `next/font/google` (Plus Jakarta Sans, Inter, JetBrains Mono).

**Spec:** `docs/superpowers/specs/2026-11-29-travalo-design.md`

---

## Global Constraints

- Node.js 22+, pnpm package manager
- Next.js 15 App Router, React 19, TypeScript strict mode
- Tailwind CSS v4 (CSS-first, `@theme` in `globals.css`)
- Bundle budget: <100 KB JS gzipped for converter page
- `vgpu` + shader <25 KB gzipped
- Function size <4.5 MB (Vercel limit)
- Zero TypeScript errors, zero ESLint warnings on `pnpm build`
- Lighthouse Performance ≥ 95 on Vercel production
- `prefers-reduced-motion` respected globally
- `"use client"` only on: `CurrencyConverter`, `CurrencyDropdown`, `QuickAmountChips`, `OfflineBadge`, `WebGPUBackground`, `Pressable`, `MagneticButton`, `ScrambleText`, `FoilCard`
- Spring config: `stiffness: 500, damping: 35` (primary), all under 200ms perceived
- `tabular-nums` on every currency rate and converted figure

---

## Review Focus

| Input / Condition | Expected Behavior | Pinned to Task |
|-------------------|-------------------|----------------|
| `navigator.onLine === false` on initial load | Converter works with cached rates, `OfflineBadge` visible | Task 8 |
| WebGPU unsupported browser (`!navigator.gpu`) | CSS fallback gradient renders, no console errors | Task 10 |
| Rapid input typing (10+ chars/sec) | Zero jitter, `tabular-nums` holds alignment, conversion instant | Task 7 |
| `prefers-reduced-motion: reduce` | All Framer Motion springs → `transition: none`, instant state changes | Task 5 |
| CurrencyFreaks API failure (5xx, timeout, CORS) | Static fallback dict used, page still renders server-side | Task 4 |

---

## File Map (Created by This Plan)

```
travalo/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   ├── sitemap.ts
│   │   ├── robots.ts
│   │   └── favicon.ico
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Navigation.tsx
│   │   │   └── Footer.tsx
│   │   ├── ui/
│   │   │   ├── Pressable.tsx
│   │   │   ├── MagneticButton.tsx
│   │   │   ├── ScrambleText.tsx
│   │   │   ├── FoilCard.tsx
│   │   │   └── index.ts
│   │   ├── currency/
│   │   │   ├── CurrencyConverter.tsx
│   │   │   ├── CurrencyDropdown.tsx
│   │   │   ├── QuickAmountChips.tsx
│   │   │   └── OfflineBadge.tsx
│   │   └── background/
│   │       └── WebGPUBackground.tsx
│   ├── features/
│   │   └── currency/
│   │       ├── types.ts
│   │       ├── currencies.ts
│   │       ├── api.ts
│   │       ├── storage.ts
│   │       └── utils.ts
│   ├── lib/
│   │   ├── clsx.ts
│   │   └── motion.ts
│   └── config/
│       └── navigation.ts
├── public/
│   └── shaders/
│       └── mesh.wgsl
├── vercel.ts
├── package.json
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
├── .gitignore
└── README.md
```

---

## Task Breakdown

### Task 1: Repository Scaffold & Config

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `postcss.config.mjs`
- Create: `vercel.ts`
- Create: `.gitignore`
- Create: `README.md`

**Interfaces:**
- Produces: Project skeleton, all tooling config, Git repo initialized

- [ ] **Step 1.1: Write `package.json`**

```json
{
  "name": "travalo",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "next": "15.1.0",
    "react": "19.0.0",
    "react-dom": "19.0.0",
    "motion": "^11.1.0",
    "sonner": "^1.5.0",
    "vgpu": "^0.6.0",
    "lucide-react": "^0.460.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.5.0"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "typescript": "^5.6.0",
    "tailwindcss": "^4.0.0",
    "postcss": "^8.4.0",
    "eslint": "^9.0.0",
    "eslint-config-next": "15.1.0"
  },
  "engines": { "node": ">=22.0.0" },
  "packageManager": "pnpm@9.0.0"
}
```

- [ ] **Step 1.2: Write `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 1.3: Write `next.config.ts`**

```ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ['lucide-react', 'motion'],
  },
};

export default nextConfig;
```

- [ ] **Step 1.4: Write `postcss.config.mjs`**

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

- [ ] **Step 1.5: Write `vercel.ts`**

```ts
import { routes, type VercelConfig } from '@vercel/config/v1';

export const config: VercelConfig = {
  framework: 'nextjs',
  buildCommand: 'pnpm build',
  devCommand: 'pnpm dev',
  installCommand: 'pnpm install',
  headers: [
    routes.cacheControl('/shaders/(.*)', { public: true, maxAge: '1 year', immutable: true }),
  ],
};
```

- [ ] **Step 1.6: Write `.gitignore`**

```
# dependencies
node_modules
.pnp
.pnp.js

# testing
coverage

# next.js
.next/
out/
build

# production
dist

# misc
.DS_Store
*.pem

# debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# local env files
.env*.local
.env

# vercel
.vercel

# typescript
*.tsbuildinfo
next-env.d.ts
```

- [ ] **Step 1.7: Write `README.md`**

```markdown
# Travalo — Fast Currency Converter & Travel Companion

Production-ready currency converter with live rates, offline support, WebGPU atmosphere, and Emil Kowalski–level motion craft. Deploys to Vercel with zero config.

## Quick Start

```bash
# Install dependencies
pnpm install

# Development server
pnpm dev

# Production build
pnpm build

# Preview production build locally
pnpm start
```

## Deploy to Vercel

### Option 1: Vercel CLI (recommended)

```bash
# Install Vercel CLI globally
npm i -g vercel

# Login
vercel login

# Deploy from project root
vercel --prod
```

### Option 2: GitHub + Vercel Dashboard

```bash
# Create GitHub repo and push
gh repo create travalo --public --source=. --remote=origin --push

# Then import in Vercel Dashboard: vercel.com/new
# Framework preset: Next.js (auto-detected)
# Build command: pnpm build
# Output directory: .next (auto)
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `CURRENCYFREAKS_API_KEY` | No | API key for currencyfreaks.com (higher rate limits). Falls back to static rates if absent. |

Add in Vercel Dashboard → Project → Settings → Environment Variables.

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
├── components/             # React components
│   ├── layout/            # Navigation, Footer
│   ├── ui/                # React Bits / dqnamo primitives
│   ├── currency/          # Converter interactive components
│   └── background/        # WebGPU canvas
├── features/currency/     # Currency domain logic (types, API, storage, utils)
├── lib/                   # Shared utilities (clsx, motion config)
└── config/                # App configuration (navigation)
```

## Tech Stack

- **Framework**: Next.js 15 (App Router, RSC)
- **Language**: TypeScript (strict)
- **Styling**: Tailwind CSS v4
- **Motion**: Framer Motion (`motion` package)
- **Toasts**: `sonner`
- **WebGPU**: `vgpu` (Vercel Labs)
- **Icons**: `lucide-react`
- **Fonts**: Plus Jakarta Sans, Inter, JetBrains Mono via `next/font/google`

## Performance Targets

- Lighthouse Performance ≥ 95
- Bundle <100 KB JS gzipped (converter page)
- WebGPU shader <25 KB gzipped
- Zero loading spinners on initial paint

## License

MIT
```

- [ ] **Step 1.8: Initialize Git repo**

```bash
git init
git branch -M main
git add .
git commit -m "chore: initial scaffold — config, package.json, README"
```

- [ ] **Step 1.9: Install dependencies**

```bash
pnpm install
```

- [ ] **Step 1.10: Verify build passes (empty app)**

```bash
pnpm build
```
Expected: Exit code 0, no TypeScript/ESLint errors

---

### Task 2: Design System — Fonts, CSS Variables, Tailwind Theme

**Files:**
- Create: `src/app/globals.css`
- Create: `src/app/layout.tsx` (shell only, no children yet)

**Interfaces:**
- Consumes: Task 1 config
- Produces: Global styles, font loading, CSS variables for colors/spacing, `@theme` tokens

- [ ] **Step 2.1: Write `src/app/globals.css`**

```css
@import "tailwindcss";

@theme {
  /* Colors — Alabaster canvas, warm neutrals, emerald accent */
  --color-canvas: #FAFAFA;
  --color-card: #FFFFFF;
  --color-border: #E4E4E7; /* zinc-200 */
  --color-border-muted: #E4E4E7CC; /* zinc-200/80 */
  --color-text: #18181B; /* zinc-900 */
  --color-text-muted: #71717A; /* zinc-500 */
  --color-accent: #059669; /* emerald-600 */
  --color-accent-hover: #047857; /* emerald-700 */
  --color-accent-light: #D1FAE5; /* emerald-100 */

  /* Fonts */
  --font-display: "Plus Jakarta Sans", sans-serif;
  --font-ui: "Inter", sans-serif;
  --font-mono: "JetBrains Mono", monospace;

  /* Spacing scale */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-10: 2.5rem;
  --space-12: 3rem;
  --space-16: 4rem;

  /* Border radius */
  --radius-sm: 0.375rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
  --radius-xl: 1rem;
  --radius-2xl: 1.5rem;

  /* Shadows — minimal, no decorative clutter */
  --shadow-card: 0 1px 3px 0 rgb(0 0 0 / 0.05), 0 1px 2px -1px rgb(0 0 0 / 0.03);
  --shadow-elevated: 0 4px 6px -1px rgb(0 0 0 / 0.05), 0 2px 4px -2px rgb(0 0 0 / 0.03);

  /* Transitions — spring-driven via motion, CSS only for reduced-motion */
  --transition-fast: 120ms cubic-bezier(0.4, 0, 0.2, 1);
  --transition-base: 180ms cubic-bezier(0.4, 0, 0.2, 1);
}

@layer base {
  :root {
    color-scheme: light;
  }

  html {
    font-family: var(--font-ui);
    background-color: var(--color-canvas);
    color: var(--color-text);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    text-rendering: optimizeLegibility;
  }

  body {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }

  /* Tabular nums on all numeric readouts */
  .tabular-nums {
    font-variant-numeric: tabular-nums;
    font-family: var(--font-mono);
  }

  /* Focus visible — clean, accessible */
  *:focus-visible {
    outline: 2px solid var(--color-accent);
    outline-offset: 2px;
  }

  /* Reduced motion — disable all transitions/animations */
  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
}

@layer utilities {
  /* Foil card shimmer — used by FoilCard component */
  .foil-shimmer {
    position: relative;
    overflow: hidden;
  }
  .foil-shimmer::before {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      110deg,
      transparent 40%,
      rgb(255 255 255 / 0.15) 50%,
      transparent 60%
    );
    transform: translateX(-100%);
    transition: transform 400ms ease-out;
  }
  .foil-shimmer:hover::before {
    transform: translateX(100%);
  }

  /* Magnetic button subtle glow */
  .magnetic-glow {
    box-shadow: 0 0 0 1px var(--color-border-muted),
                0 2px 8px -2px rgb(0 0 0 / 0.08);
  }
  .magnetic-glow:hover {
    box-shadow: 0 0 0 1px var(--color-accent-light),
                0 4px 16px -4px rgb(5 150 105 / 0.2);
  }
}
```

- [ ] **Step 2.2: Write `src/app/layout.tsx` (shell)**

```tsx
import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

export const metadata: Metadata = {
  title: 'Travalo — Fast Currency Converter & Travel Companion',
  description: 'Instant, offline-capable currency conversion with live rates. Built for travelers.',
  metadataBase: new URL('https://travalo.app'),
  openGraph: {
    title: 'Travalo — Fast Currency Converter & Travel Companion',
    description: 'Instant, offline-capable currency conversion with live rates. Built for travelers.',
    type: 'website',
    locale: 'en_US',
    siteName: 'Travalo',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Travalo — Fast Currency Converter & Travel Companion',
    description: 'Instant, offline-capable currency conversion with live rates.',
  },
  robots: { index: true, follow: true },
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/favicon.ico',
  },
  manifest: '/site.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#FAFAFA',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-display',
  weight: ['400', '500', '600', '700', '800'],
});

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-ui',
  weight: ['400', '500', '600', '700'],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-mono',
  weight: ['400', '500', '600', '700'],
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const fontClass = `${plusJakarta.variable} ${inter.variable} ${jetbrainsMono.variable}`;

  return (
    <html lang="en" className={fontClass}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        {children}
      </body>
    </html>
  );
}
```

- [ ] **Step 2.3: Verify dev server starts**

```bash
pnpm dev
```
Expected: `http://localhost:3000` loads blank page (no children yet), no console errors

---

### Task 3: Configuration & Shared Utilities

**Files:**
- Create: `src/config/navigation.ts`
- Create: `src/lib/clsx.ts`
- Create: `src/lib/motion.ts`

**Interfaces:**
- Produces: Navigation config, `cn()` utility, shared spring config + reduced-motion hook

- [ ] **Step 3.1: Write `src/config/navigation.ts`**

```ts
export interface NavItem {
  href: string;
  label: string;
  active?: boolean;
  soon?: boolean;
}

export const navigation: NavItem[] = [
  { href: '/', label: 'Currency', active: true },
  { href: '/flights', label: 'Flights', soon: true },
  { href: '/stays', label: 'Stays', soon: true },
];
```

- [ ] **Step 3.2: Write `src/lib/clsx.ts`**

```ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

- [ ] **Step 3.3: Write `src/lib/motion.ts`**

```ts
import { useMediaQuery } from 'motion/react';

/** Shared spring config — Emil Kowalski spec */
export const spring = {
  stiff: { type: 'spring', stiffness: 500, damping: 35 } as const,      // ~180ms
  medium: { type: 'spring', stiffness: 400, damping: 30 } as const,    // ~200ms
  soft: { type: 'spring', stiffness: 300, damping: 25 } as const,      // ~300ms
  snappy: { type: 'spring', stiffness: 600, damping: 40 } as const,    // ~120ms
  gentle: { type: 'spring', stiffness: 200, damping: 20 } as const,    // ~400ms
} as const;

/** Press scale for tactile feedback */
export const pressScale = 0.97 as const;

/** Hook: returns true if user prefers reduced motion */
export function useReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}

/** Returns spring config or instant transition based on reduced motion */
export function getTransition<T extends Record<string, unknown>>(reduced: boolean, config: T): T | { duration: 0 } {
  return reduced ? { duration: 0 } : config;
}
```

- [ ] **Step 3.4: Verify TypeScript compiles**

```bash
pnpm tsc --noEmit
```
Expected: Exit code 0

---

### Task 4: Currency Feature — Types, Static Data, API, Storage, Utils

**Files:**
- Create: `src/features/currency/types.ts`
- Create: `src/features/currency/currencies.ts`
- Create: `src/features/currency/api.ts`
- Create: `src/features/currency/storage.ts`
- Create: `src/features/currency/utils.ts`

**Interfaces:**
- Consumes: Task 3 utilities
- Produces: All currency domain logic — types, 15 currencies with flags, server fetch with fallback, localStorage cache, format/convert helpers

- [ ] **Step 4.1: Write `src/features/currency/types.ts`**

```ts
export interface Currency {
  code: string;
  name: string;
  flag: string;        // Emoji flag
  symbol: string;
  symbolNative?: string;
}

export interface RateResponse {
  base: string;
  date: string;
  rates: Record<string, number>;
  timestamp: number;   // Unix ms when fetched
  source: 'live' | 'fallback' | 'cache';
}

export interface ConverterState {
  fromCurrency: Currency;
  toCurrency: Currency;
  fromAmount: string;
  toAmount: string;
  rate: number;
  isOffline: boolean;
  lastUpdated: number | null;
}
```

- [ ] **Step 4.2: Write `src/features/currency/currencies.ts`**

```ts
import type { Currency } from './types';

export const CURRENCIES: Currency[] = [
  { code: 'USD', name: 'US Dollar', flag: '🇺🇸', symbol: '$' },
  { code: 'EUR', name: 'Euro', flag: '🇪🇺', symbol: '€' },
  { code: 'GBP', name: 'British Pound', flag: '🇬🇧', symbol: '£' },
  { code: 'JPY', name: 'Japanese Yen', flag: '🇯🇵', symbol: '¥' },
  { code: 'AED', name: 'UAE Dirham', flag: '🇦🇪', symbol: 'د.إ' },
  { code: 'CHF', name: 'Swiss Franc', flag: '🇨🇭', symbol: 'CHF' },
  { code: 'CAD', name: 'Canadian Dollar', flag: '🇨🇦', symbol: 'CA$' },
  { code: 'AUD', name: 'Australian Dollar', flag: '🇦🇺', symbol: 'A$' },
  { code: 'SGD', name: 'Singapore Dollar', flag: '🇸🇬', symbol: 'S$' },
  { code: 'CNY', name: 'Chinese Yuan', flag: '🇨🇳', symbol: '¥' },
  { code: 'INR', name: 'Indian Rupee', flag: '🇮🇳', symbol: '₹' },
  { code: 'KRW', name: 'Korean Won', flag: '🇰🇷', symbol: '₩' },
  { code: 'BRL', name: 'Brazilian Real', flag: '🇧🇷', symbol: 'R$' },
  { code: 'MXN', name: 'Mexican Peso', flag: '🇲🇽', symbol: 'MX$' },
  { code: 'ZAR', name: 'South African Rand', flag: '🇿🇦', symbol: 'R' },
] as const;

export const CURRENCY_MAP: Record<string, Currency> = Object.fromEntries(
  CURRENCIES.map((c) => [c.code, c])
);

export const DEFAULT_FROM = CURRENCY_MAP.USD!;
export const DEFAULT_TO = CURRENCY_MAP.EUR!;

export function getCurrency(code: string): Currency | undefined {
  return CURRENCY_MAP[code];
}

export function getAllCurrencies(): Currency[] {
  return CURRENCIES;
}
```

- [ ] **Step 4.3: Write `src/features/currency/api.ts`**

```ts
import type { RateResponse } from './types';
import { CURRENCY_MAP } from './currencies';

const CURRENCYFREAKS_URL = 'https://open-rates.currencyfreaks.com/v2.0/rates/latest';
const REVALIDATE_SECONDS = 3600; // 1 hour

/** Static fallback rates (USD base) — updated periodically */
const FALLBACK_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 149.5,
  AED: 3.67,
  CHF: 0.88,
  CAD: 1.36,
  AUD: 1.52,
  SGD: 1.34,
  CNY: 7.24,
  INR: 83.1,
  KRW: 1320,
  BRL: 4.95,
  MXN: 17.8,
  ZAR: 18.3,
};

/** Server-side fetch with caching and fallback */
export async function fetchRates(): Promise<RateResponse> {
  const apiKey = process.env.CURRENCYFREAKS_API_KEY;
  const url = apiKey ? `${CURRENCYFREAKS_URL}?apikey=${apiKey}` : CURRENCYFREAKS_URL;

  try {
    const response = await fetch(url, {
      next: { revalidate: REVALIDATE_SECONDS },
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    const rates = data.rates as Record<string, string>;

    // Normalize to our currency codes, base USD
    const normalized: Record<string, number> = { USD: 1 };
    for (const code of Object.keys(CURRENCY_MAP)) {
      if (rates[code]) {
        normalized[code] = parseFloat(rates[code]);
      }
    }

    return {
      base: 'USD',
      date: data.date || new Date().toISOString().split('T')[0],
      rates: normalized,
      timestamp: Date.now(),
      source: 'live',
    };
  } catch {
    // Fallback to static rates
    return {
      base: 'USD',
      date: new Date().toISOString().split('T')[0],
      rates: FALLBACK_RATES,
      timestamp: Date.now(),
      source: 'fallback',
    };
  }
}

/** Convert amount using rates (base USD) */
export function convertAmount(
  amount: number,
  fromCode: string,
  toCode: string,
  rates: Record<string, number>
): number {
  const fromRate = rates[fromCode] ?? 1;
  const toRate = rates[toCode] ?? 1;
  return (amount / fromRate) * toRate;
}

/** Get rate fromCode → toCode */
export function getRate(fromCode: string, toCode: string, rates: Record<string, number>): number {
  const fromRate = rates[fromCode] ?? 1;
  const toRate = rates[toCode] ?? 1;
  return toRate / fromRate;
}
```

- [ ] **Step 4.4: Write `src/features/currency/storage.ts`**

```ts
import type { RateResponse } from './types';

const STORAGE_KEYS = {
  RATES: 'travalo:rates',
  SELECTIONS: 'travalo:selections',
  LAST_FETCH: 'travalo:lastFetch',
} as const;

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export function saveRates(rates: RateResponse): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS.RATES, JSON.stringify(rates));
    localStorage.setItem(STORAGE_KEYS.LAST_FETCH, Date.now().toString());
  } catch {
    // Quota exceeded, ignore
  }
}

export function loadRates(): RateResponse | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.RATES);
    if (!stored) return null;
    const parsed = JSON.parse(stored) as RateResponse;
    const lastFetch = Number(localStorage.getItem(STORAGE_KEYS.LAST_FETCH) ?? '0');
    if (Date.now() - lastFetch > CACHE_TTL_MS) return null;
    return { ...parsed, source: 'cache' };
  } catch {
    return null;
  }
}

export function saveSelections(fromCode: string, toCode: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS.SELECTIONS, JSON.stringify({ fromCode, toCode }));
  } catch {
    // Ignore
  }
}

export function loadSelections(): { fromCode: string; toCode: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.SELECTIONS);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export function isCacheValid(): boolean {
  if (typeof window === 'undefined') return false;
  const lastFetch = Number(localStorage.getItem(STORAGE_KEYS.LAST_FETCH) ?? '0');
  return Date.now() - lastFetch < CACHE_TTL_MS;
}
```

- [ ] **Step 4.5: Write `src/features/currency/utils.ts`**

```ts
import type { Currency } from './types';
import { CURRENCY_MAP } from './currencies';

/** Format number with locale-aware grouping, max 4 decimals, no trailing zeros */
export function formatNumber(value: number, currency?: Currency): string {
  const abs = Math.abs(value);
  const decimals = abs >= 100 ? 0 : abs >= 1 ? 2 : abs >= 0.01 ? 3 : 4;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(value);
  return currency ? `${currency.symbol}${formatted}` : formatted;
}

/** Parse input string to number, handling commas, currency symbols */
export function parseAmount(input: string): number {
  const cleaned = input.replace(/[^\d.-]/g, '');
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : 0;
}

/** Validate currency code exists in our list */
export function isValidCurrency(code: string): boolean {
  return code in CURRENCY_MAP;
}

/** Debounce helper for client-side rate refresh */
export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  ms: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), ms);
  };
}

/** Quick amount presets for travel */
export const QUICK_AMOUNTS = [1, 5, 10, 25, 50, 100, 500] as const;
```

- [ ] **Step 4.6: Verify all currency modules compile**

```bash
pnpm tsc --noEmit
```
Expected: Exit code 0

---

### Task 5: UI Primitives — React Bits / dqnamo Components

**Files:**
- Create: `src/components/ui/Pressable.tsx`
- Create: `src/components/ui/MagneticButton.tsx`
- Create: `src/components/ui/ScrambleText.tsx`
- Create: `src/components/ui/FoilCard.tsx`
- Create: `src/components/ui/index.ts`

**Interfaces:**
- Consumes: `motion` (Framer Motion), `src/lib/motion.ts`, `src/lib/clsx.ts`
- Produces: Reusable interactive primitives — all `"use client"`

- [ ] **Step 5.1: Write `src/components/ui/Pressable.tsx`**

```tsx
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
```

- [ ] **Step 5.2: Write `src/components/ui/MagneticButton.tsx`**

```tsx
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
```

- [ ] **Step 5.3: Write `src/components/ui/ScrambleText.tsx`**

```tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/clsx';
import { spring } from '@/lib/motion';
import { useReducedMotion } from '@/lib/motion';

const CHARS = '0123456789.,';

interface ScrambleTextProps {
  value: string;
  className?: string;
  duration?: number; // ms, default 300
  scrambleDuration?: number; // ms, default 150
}

export function ScrambleText({ value, className, duration = 300, scrambleDuration = 150 }: ScrambleTextProps) {
  const reduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const prevValueRef = useRef(value);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (reduced || value === prevValueRef.current) {
      setDisplayValue(value);
      prevValueRef.current = value;
      return;
    }

    const from = prevValueRef.current;
    const to = value;
    const maxLen = Math.max(from.length, to.length);
    let elapsed = 0;
    const frameTime = 16; // ~60fps

    const animate = () => {
      elapsed += frameTime;
      const progress = Math.min(elapsed / duration, 1);
      const scrambleProgress = Math.min(elapsed / scrambleDuration, 1);

      let result = '';
      for (let i = 0; i < maxLen; i++) {
        const fromChar = from[i] ?? '';
        const toChar = to[i] ?? '';

        if (progress >= 1) {
          result += toChar;
        } else if (scrambleProgress >= 1) {
          // Transition phase: interpolate between from and to
          const t = (progress - scrambleProgress / (duration / scrambleDuration)) / (1 - scrambleProgress / (duration / scrambleDuration));
          result += t > 0.5 ? toChar : fromChar;
        } else {
          // Scramble phase: random chars
          result += CHARS[Math.floor(Math.random() * CHARS.length)];
        }
      }

      setDisplayValue(result);

      if (progress < 1) {
        timeoutRef.current = setTimeout(animate, frameTime);
      } else {
        prevValueRef.current = to;
      }
    };

    animate();

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [value, duration, scrambleDuration, reduced]);

  return (
    <motion.span
      className={cn('tabular-nums font-mono inline-block', className)}
      animate={reduced ? {} : { key: value }}
      transition={spring.soft}
    >
      {displayValue}
    </motion.span>
  );
}
```

- [ ] **Step 5.4: Write `src/components/ui/FoilCard.tsx`**

```tsx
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
```

- [ ] **Step 5.5: Write `src/components/ui/index.ts`**

```ts
export { Pressable } from './Pressable';
export { MagneticButton } from './MagneticButton';
export { ScrambleText } from './ScrambleText';
export { FoilCard } from './FoilCard';
```

- [ ] **Step 5.6: Verify UI primitives compile**

```bash
pnpm tsc --noEmit
```
Expected: Exit code 0

---

### Task 6: Layout Components — Navigation & Footer

**Files:**
- Create: `src/components/layout/Navigation.tsx`
- Create: `src/components/layout/Footer.tsx`

**Interfaces:**
- Consumes: `src/config/navigation.ts`, `src/lib/clsx.ts`, `lucide-react` (Menu, X for mobile)
- Produces: RSC layout components (no `"use client"`)

- [ ] **Step 6.1: Write `src/components/layout/Navigation.tsx`**

```tsx
import Link from 'next/link';
import { navigation, type NavItem } from '@/config/navigation';
import { cn } from '@/lib/clsx';

export function Navigation() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200/80 bg-white/80 backdrop-blur-sm">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
        <div className="flex h-16 items-center justify-between">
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
```

- [ ] **Step 6.2: Write `src/components/layout/Footer.tsx`**

```tsx
import { cn } from '@/lib/clsx';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-zinc-200/80 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <p className="text-sm text-zinc-500">
            © {year} Travalo. Built for travelers.
          </p>
          <div className="flex items-center gap-6 text-sm">
            <a href="/privacy" className="text-zinc-500 hover:text-zinc-700 transition-colors">
              Privacy
            </a>
            <a href="/terms" className="text-zinc-500 hover:text-zinc-700 transition-colors">
              Terms
            </a>
            <a
              href="https://github.com/samprit/travalo"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-500 hover:text-zinc-700 transition-colors"
              aria-label="GitHub repository"
            >
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.305-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
```

- [ ] **Step 6.3: Verify layout components compile**

```bash
pnpm tsc --noEmit
```
Expected: Exit code 0

---

### Task 7: Currency Converter — Core Interactive Component

**Files:**
- Create: `src/components/currency/CurrencyConverter.tsx`
- Create: `src/components/currency/CurrencyDropdown.tsx`
- Create: `src/components/currency/QuickAmountChips.tsx`
- Create: `src/components/currency/OfflineBadge.tsx`

**Interfaces:**
- Consumes: All feature/currency modules, UI primitives, `sonner` for toasts
- Produces: Main `"use client"` converter with input, dropdowns, swap, copy, quick amounts, offline badge

- [ ] **Step 7.1: Write `src/components/currency/CurrencyDropdown.tsx`**

```tsx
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
```

- [ ] **Step 7.2: Write `src/components/currency/QuickAmountChips.tsx`**

```tsx
'use client';

import { motion } from 'motion/react';
import { cn } from '@/lib/clsx';
import { Pressable } from '@/components/ui';
import { spring, useReducedMotion } from '@/lib/motion';
import { QUICK_AMOUNTS } from '@/features/currency/utils';

interface QuickAmountChipsProps {
  amounts: readonly number[];
  onSelect: (amount: number) => void;
  activeAmount?: number;
  fromCurrencySymbol: string;
  toCurrencySymbol: string;
  convertedAmounts: Record<number, number>;
  className?: string;
}

export function QuickAmountChips({
  amounts,
  onSelect,
  activeAmount,
  fromCurrencySymbol,
  toCurrencySymbol,
  convertedAmounts,
  className,
}: QuickAmountChipsProps) {
  const reduced = useReducedMotion();

  return (
    <div className={cn('flex flex-wrap gap-2', className)} role="group" aria-label="Quick amounts">
      {amounts.map((amount, index) => (
        <motion.button
          key={amount}
          className={cn(
            'relative px-3 py-1.5 rounded-xl text-sm font-medium transition-colors',
            'border border-zinc-200 bg-white',
            'hover:bg-zinc-50 active:bg-zinc-100',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500',
            activeAmount === amount && 'bg-emerald-50 border-emerald-200 text-emerald-700'
          )}
          whileTap={{ scale: reduced ? 1 : 0.95 }}
          transition={reduced ? { duration: 0 } : spring.snappy}
          onClick={() => onSelect(amount)}
          style={{ animationDelay: reduced ? 0 : `${index * 30}ms` }}
          initial={reduced ? {} : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0 } : { ...spring.stiff, delay: index * 0.03 }}
        >
          <span className="tabular-nums font-mono">{fromCurrencySymbol}{amount}</span>
          <span className="ml-2 px-2 py-0.5 text-[10px] font-medium text-zinc-500 bg-zinc-100 rounded-full">
            ≈{toCurrencySymbol}{formatQuick(convertedAmounts[amount])}
          </span>
        </motion.button>
      ))}
    </div>
  );
}

function formatQuick(value: number): string {
  if (value >= 1000) return (value / 1000).toFixed(1) + 'k';
  if (value >= 1) return value.toFixed(2);
  return value.toFixed(4);
}
```

- [ ] **Step 7.3: Write `src/components/currency/OfflineBadge.tsx`**

```tsx
'use client';

import { motion } from 'motion/react';
import { cn } from '@/lib/clsx';
import { WifiOff, RefreshCw } from 'lucide-react';
import { spring, useReducedMotion } from '@/lib/motion';

interface OfflineBadgeProps {
  isOffline: boolean;
  onRetry?: () => void;
  className?: string;
}

export function OfflineBadge({ isOffline, onRetry, className }: OfflineBadgeProps) {
  const reduced = useReducedMotion();

  if (!isOffline) return null;

  return (
    <motion.div
      initial={reduced ? {} : { opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : spring.soft}
      className={cn(
        'fixed bottom-4 right-4 z-50 flex items-center gap-2 px-3 py-2 rounded-xl',
        'bg-zinc-900 text-white text-sm font-medium shadow-lg',
        'border border-zinc-700',
        className
      )}
      role="status"
      aria-live="polite"
    >
      <WifiOff className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
      <span>Offline — using cached rates</span>
      {onRetry && (
        <button
          onClick={onRetry}
          className="ml-1 px-2 py-1 text-xs font-medium text-zinc-900 bg-emerald-400 rounded-lg hover:bg-emerald-300 transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5 inline-block mr-1" />
          Retry
        </button>
      )}
    </motion.div>
  );
}
```

- [ ] **Step 7.4: Write `src/components/currency/CurrencyConverter.tsx`**

```tsx
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/clsx';
import { SwapHorizontal, Copy, Check, ArrowRightLeft } from 'lucide-react';
import { Pressable, MagneticButton, ScrambleText } from '@/components/ui';
import { CurrencyDropdown } from './CurrencyDropdown';
import { QuickAmountChips } from './QuickAmountChips';
import { OfflineBadge } from './OfflineBadge';
import { FoilCard } from '@/components/ui';
import type { Currency, RateResponse, ConverterState } from '@/features/currency/types';
import { convertAmount, getRate, parseAmount, formatNumber } from '@/features/currency/utils';
import { getAllCurrencies, DEFAULT_FROM, DEFAULT_TO } from '@/features/currency/currencies';
import { loadRates, saveRates, loadSelections, saveSelections, isCacheValid } from '@/features/currency/storage';
import { spring, useReducedMotion, pressScale } from '@/lib/motion';
import { toast } from 'sonner';

interface CurrencyConverterProps {
  initialRates: RateResponse;
}

export function CurrencyConverter({ initialRates }: CurrencyConverterProps) {
  const reduced = useReducedMotion();
  const [state, setState] = useState<ConverterState>(() => {
    // Initialize from localStorage if available
    const savedSelections = loadSelections();
    const fromCurrency = savedSelections?.fromCode
      ? getAllCurrencies().find((c) => c.code === savedSelections.fromCode) ?? DEFAULT_FROM
      : DEFAULT_FROM;
    const toCurrency = savedSelections?.toCode
      ? getAllCurrencies().find((c) => c.code === savedSelections.toCode) ?? DEFAULT_TO
      : DEFAULT_TO;

    return {
      fromCurrency,
      toCurrency,
      fromAmount: '1',
      toAmount: '',
      rate: 1,
      isOffline: false,
      lastUpdated: initialRates.timestamp,
    };
  });

  const [rates, setRates] = useState<Record<string, number>>(initialRates.rates);
  const [rateSource, setRateSource] = useState<'live' | 'fallback' | 'cache'>(initialRates.source);
  const [mounted, setMounted] = useState(false);

  // Sync rates from server props on mount
  useEffect(() => {
    setRates(initialRates.rates);
    setRateSource(initialRates.source);
    setMounted(true);

    // Check if we should show offline badge
    const offline = !navigator.onLine && isCacheValid();
    if (offline) {
      const cached = loadRates();
      if (cached) {
        setRates(cached.rates);
        setRateSource('cache');
        setState((s) => ({ ...s, isOffline: true, lastUpdated: cached.timestamp }));
      }
    }
  }, [initialRates]);

  // Persist selections
  useEffect(() => {
    if (mounted) {
      saveSelections(state.fromCurrency.code, state.toCurrency.code);
    }
  }, [state.fromCurrency.code, state.toCurrency.code, mounted]);

  // Compute conversion
  const toAmount = useMemo(() => {
    const amount = parseAmount(state.fromAmount);
    if (amount === 0) return '0';
    const converted = convertAmount(amount, state.fromCurrency.code, state.toCurrency.code, rates);
    return formatNumber(converted, state.toCurrency);
  }, [state.fromAmount, state.fromCurrency.code, state.toCurrency.code, rates]);

  const currentRate = useMemo(() => {
    return getRate(state.fromCurrency.code, state.toCurrency.code, rates);
  }, [state.fromCurrency.code, state.toCurrency.code, rates]);

  // Update toAmount display (for ScrambleText)
  useEffect(() => {
    setState((s) => ({ ...s, toAmount, rate: currentRate }));
  }, [toAmount, currentRate]);

  // Quick amount converted values
  const quickConverted = useMemo(() => {
    const result: Record<number, number> = {};
    for (const amount of [1, 5, 10, 25, 50, 100, 500]) {
      result[amount] = convertAmount(amount, state.fromCurrency.code, state.toCurrency.code, rates);
    }
    return result;
  }, [state.fromCurrency.code, state.toCurrency.code, rates]);

  const handleFromAmountChange = useCallback((value: string) => {
    // Allow empty, decimals, numbers only
    const cleaned = value.replace(/[^\d.]/g, '').replace(/\.(?=.*\.)/g, '');
    setState((s) => ({ ...s, fromAmount: cleaned }));
  }, []);

  const handleSwap = useCallback(() => {
    setState((s) => ({
      ...s,
      fromCurrency: s.toCurrency,
      toCurrency: s.fromCurrency,
      fromAmount: s.toAmount.replace(/[^\d.]/g, ''),
    }));
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(state.toAmount.replace(/[^\d.]/g, ''));
      toast.success('Copied to clipboard', {
        description: `${state.toAmount} ${state.toCurrency.code}`,
        duration: 2000,
      });
    } catch {
      toast.error('Failed to copy');
    }
  }, [state.toAmount, state.toCurrency.code]);

  const handleQuickSelect = useCallback((amount: number) => {
    setState((s) => ({ ...s, fromAmount: amount.toString() }));
  }, []);

  const handleRetry = useCallback(async () => {
    if (!navigator.onLine) return;
    try {
      const response = await fetch('/api/rates');
      if (response.ok) {
        const data = await response.json();
        setRates(data.rates);
        setRateSource(data.source);
        saveRates(data);
        setState((s) => ({ ...s, isOffline: false, lastUpdated: data.timestamp }));
        toast.success('Rates updated');
      }
    } catch {
      toast.error('Failed to refresh rates');
    }
  }, []);

  const handleFromCurrencyChange = useCallback((currency: Currency) => {
    setState((s) => ({ ...s, fromCurrency: currency }));
  }, []);

  const handleToCurrencyChange = useCallback((currency: Currency) => {
    setState((s) => ({ ...s, toCurrency: currency }));
  }, []);

  if (!mounted) {
    return (
      <FoilCard className="w-full">
        <div className="space-y-6" aria-busy="true">
          <div className="h-12 bg-zinc-100 rounded-xl animate-pulse" />
          <div className="h-12 bg-zinc-100 rounded-xl animate-pulse" />
          <div className="h-24 bg-zinc-100 rounded-xl animate-pulse" />
          <div className="h-20 bg-zinc-100 rounded-xl animate-pulse" />
        </div>
      </FoilCard>
    );
  }

  return (
    <FoilCard className="w-full max-w-2xl mx-auto" entranceDelay={0.1}>
      <OfflineBadge isOffline={state.isOffline} onRetry={handleRetry} />

      {/* From Currency */}
      <div className="space-y-2">
        <label htmlFor="from-amount" className="sr-only">
          Amount in {state.fromCurrency.code}
        </label>
        <CurrencyDropdown
          label="From currency"
          value={state.fromCurrency}
          onChange={handleFromCurrencyChange}
          currencies={getAllCurrencies()}
        />
      </div>

      {/* Amount Input */}
      <div className="relative">
        <input
          id="from-amount"
          type="text"
          inputMode="decimal"
          value={state.fromAmount}
          onChange={(e) => handleFromAmountChange(e.target.value)}
          className={cn(
            'w-full h-16 px-4 text-right text-3xl sm:text-4xl font-mono tabular-nums',
            'bg-transparent border-0 outline-none placeholder:text-zinc-400',
            'focus:ring-0'
          )}
          placeholder="0"
          aria-label={`Amount in ${state.fromCurrency.code}`}
          autoComplete="off"
        />
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 text-2xl font-medium">
          {state.fromCurrency.symbol}
        </span>
      </div>

      {/* Swap Button */}
      <div className="flex justify-center my-4">
        <MagneticButton
          variant="ghost"
          size="sm"
          onClick={handleSwap}
          aria-label="Swap currencies"
          magneticStrength={0.2}
        >
          <motion.span
            animate={{ rotate: 0 }}
            transition={reduced ? { duration: 0 } : spring.stiff}
            whileTap={{ rotate: 180, scale: pressScale }}
          >
            <ArrowRightLeft className="h-5 w-5 text-zinc-600" />
          </motion.span>
        </MagneticButton>
      </div>

      {/* To Currency */}
      <div className="space-y-2">
        <label htmlFor="to-amount" className="sr-only">
          Amount in {state.toCurrency.code}
        </label>
        <CurrencyDropdown
          label="To currency"
          value={state.toCurrency}
          onChange={handleToCurrencyChange}
          currencies={getAllCurrencies()}
        />
      </div>

      {/* Converted Amount Display */}
      <div className="relative pt-4">
        <div className="absolute left-4 top-4 text-zinc-400 text-2xl font-medium">
          {state.toCurrency.symbol}
        </div>
        <div className="pl-10 pr-4">
          <ScrambleText
            value={state.toAmount}
            className="text-3xl sm:text-4xl font-semibold text-zinc-900 text-right"
            duration={300}
            scrambleDuration={150}
          />
        </div>
        <div className="mt-3 flex items-center justify-end gap-3">
          <span className="text-sm text-zinc-500 tabular-nums font-mono">
            1 {state.fromCurrency.code} = {formatNumber(currentRate, state.toCurrency)} {state.toCurrency.code}
          </span>
          <MagneticButton
            variant="secondary"
            size="sm"
            onClick={handleCopy}
            aria-label="Copy converted amount"
            magneticStrength={0.15}
          >
            <motion.span
              initial={{ scale: 1 }}
              animate={{ scale: 1 }}
              transition={reduced ? { duration: 0 } : spring.snappy}
            >
              <Copy className="h-4 w-4" />
            </motion.span>
            <span className="hidden sm:inline">Copy</span>
          </MagneticButton>
        </div>
      </div>

      {/* Rate Source Badge */}
      <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">
        <span>
          Rate: {rateSource === 'live' ? 'Live' : rateSource === 'cache' ? 'Cached' : 'Fallback'} •{' '}
          Updated {new Date(state.lastUpdated).toLocaleString()}
        </span>
        {rateSource !== 'live' && navigator.onLine && (
          <Pressable variant="ghost" size="sm" onClick={handleRetry}>
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            Refresh
          </Pressable>
        )}
      </div>

      {/* Quick Amount Reference */}
      <div className="mt-6 pt-6 border-t border-zinc-200/50">
        <p className="mb-3 text-sm font-medium text-zinc-700">Quick reference</p>
        <QuickAmountChips
          amounts={[1, 5, 10, 25, 50, 100, 500]}
          onSelect={handleQuickSelect}
          activeAmount={parseAmount(state.fromAmount)}
          fromCurrencySymbol={state.fromCurrency.symbol}
          toCurrencySymbol={state.toCurrency.symbol}
          convertedAmounts={quickConverted}
        />
      </div>
    </FoilCard>
  );
}
```

- [ ] **Step 7.5: Verify converter components compile**

```bash
pnpm tsc --noEmit
```
Expected: Exit code 0

---

### Task 8: WebGPU Background — vgpu Canvas + CSS Fallback

**Files:**
- Create: `public/shaders/mesh.wgsl`
- Create: `src/components/background/WebGPUBackground.tsx`

**Interfaces:**
- Consumes: `vgpu`, `src/lib/motion.ts`
- Produces: `"use client"` canvas component with WebGPU shader, graceful CSS fallback

- [ ] **Step 8.1: Write `public/shaders/mesh.wgsl`**

```wgsl
// Subtle reactive gradient mesh — Travalo background shader
// Ported from vgpu examples, optimized for <25 KB gzipped

struct Uniforms {
  uTime: f32,
  uMouse: vec2<f32>,
  uResolution: vec2<f32>,
}

@group(0) @binding(0) var<uniform> uniforms: Uniforms;

@vertex
fn vs_main(@builtin(vertex_index) vertexIndex: u32) -> @builtin(position) vec4<f32> {
  // Full-screen triangle
  var positions = array<vec2<f32>, 3>(
    vec2<f32>(-1.0, -1.0),
    vec2<f32>(3.0, -1.0),
    vec2<f32>(-1.0, 3.0)
  );
  return vec4<f32>(positions[vertexIndex], 0.0, 1.0);
}

@fragment
fn fs_main(@builtin(position) fragCoord: vec4<f32>) -> @location(0) vec4<f32> {
  let uv = fragCoord.xy / uniforms.uResolution;
  let time = uniforms.uTime * 0.3;
  let mouse = uniforms.uMouse / uniforms.uResolution;

  // Base color — warm alabaster with emerald tint
  var color = vec3<f32>(0.98, 0.98, 0.97);

  // Layered noise gradients
  let n1 = noise(uv * 2.0 + time * 0.5);
  let n2 = noise(uv * 4.0 - time * 0.3 + mouse * 0.5);
  let n3 = noise(uv * 8.0 + time * 0.1);

  // Emerald-tinted mesh distortion
  let distortion = n1 * 0.02 + n2 * 0.015 + n3 * 0.008;

  // Color stops
  let c1 = vec3<f32>(0.95, 0.98, 0.95); // Light emerald tint
  let c2 = vec3<f32>(0.98, 0.98, 0.97); // Alabaster
  let c3 = vec3<f32>(0.92, 0.96, 0.92); // Deeper emerald

  color = mix(c2, c1, smoothstep(0.3, 0.7, distortion + n1 * 0.5));
  color = mix(color, c3, smoothstep(0.6, 0.9, distortion + n2 * 0.3));

  // Subtle vignette
  let vignette = 1.0 - length(uv - 0.5) * 0.3;
  color *= vignette;

  return vec4<f32>(color, 1.0);
}

// Simple 2D noise
fn noise(p: vec2<f32>) -> f32 {
  let n = fract(sin(dot(p, vec2<f32>(12.9898, 78.233))) * 43758.5453);
  return n * 2.0 - 1.0;
}
```

- [ ] **Step 8.2: Write `src/components/background/WebGPUBackground.tsx`**

```tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/clsx';
import { spring, useReducedMotion } from '@/lib/motion';

interface WebGPUBackgroundProps {
  className?: string;
}

export function WebGPUBackground({ className }: WebGPUBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webgpuSupported, setWebgpuSupported] = useState(false);
  const [webgpuError, setWebgpuError] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Check WebGPU support
    if (!navigator.gpu) {
      setWebgpuSupported(false);
      return;
    }

    async function initWebGPU() {
      try {
        const adapter = await navigator.gpu.requestAdapter({
          powerPreference: 'low-power',
        });
        if (!adapter) {
          setWebgpuSupported(false);
          return;
        }

        const device = await adapter.requestDevice({
          requiredLimits: {
            maxTextureDimension2D: 2048,
          },
        });

        const context = canvas.getContext('webgpu');
        if (!context) {
          setWebgpuSupported(false);
          return;
        }

        const format = navigator.gpu.getPreferredCanvasFormat();
        context.configure({
          device,
          format,
          alphaMode: 'opaque',
        });

        // Load shader
        const shaderResponse = await fetch('/shaders/mesh.wgsl');
        const shaderCode = await shaderResponse.text();

        const pipeline = device.createRenderPipeline({
          layout: 'auto',
          vertex: {
            module: device.createShaderModule({ code: shaderCode }),
            entryPoint: 'vs_main',
          },
          fragment: {
            module: device.createShaderModule({ code: shaderCode }),
            entryPoint: 'fs_main',
            targets: [{ format }],
          },
          primitive: { topology: 'triangle-list' },
        });

        // Uniform buffer
        const uniformBufferSize = 4 * 4 + 2 * 4 + 2 * 4; // uTime(4) + uMouse(8) + uResolution(8) = 24 bytes, aligned to 32
        const uniformBuffer = device.createBuffer({
          size: 32,
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });

        const bindGroup = device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
        });

        // Mouse tracking
        let mouseX = 0;
        let mouseY = 0;
        const handleMouseMove = (e: MouseEvent) => {
          const rect = canvas.getBoundingClientRect();
          mouseX = e.clientX - rect.left;
          mouseY = e.clientY - rect.top;
        };
        canvas.addEventListener('mousemove', handleMouseMove);
        canvas.addEventListener('touchmove', (e) => {
          const rect = canvas.getBoundingClientRect();
          const touch = e.touches[0];
          mouseX = touch.clientX - rect.left;
          mouseY = touch.clientY - rect.top;
        }, { passive: true });

        let startTime = performance.now();
        let animationId: number;

        function frame() {
          const now = performance.now();
          const time = (now - startTime) / 1000;

          // Resize canvas if needed
          if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
            canvas.width = canvas.clientWidth;
            canvas.height = canvas.clientHeight;
          }

          // Update uniforms
          const uniforms = new Float32Array(8); // 32 bytes
          uniforms[0] = time;
          uniforms[1] = mouseX;
          uniforms[2] = mouseY;
          uniforms[3] = 0; // padding
          uniforms[4] = canvas.width;
          uniforms[5] = canvas.height;
          uniforms[6] = 0; // padding
          uniforms[7] = 0; // padding

          device.queue.writeBuffer(uniformBuffer, 0, uniforms);

          // Render
          const encoder = device.createCommandEncoder();
          const pass = encoder.beginRenderPass({
            colorAttachments: [{
              view: context.getCurrentTexture().createView(),
              clearValue: { r: 0.98, g: 0.98, b: 0.97, a: 1.0 },
              loadOp: 'clear',
              storeOp: 'store',
            }],
          });
          pass.setPipeline(pipeline);
          pass.setBindGroup(0, bindGroup);
          pass.draw(3); // Triangle
          pass.end();
          device.queue.submit([encoder.finish()]);

          animationId = requestAnimationFrame(frame);
        }

        animationId = requestAnimationFrame(frame);
        setWebgpuSupported(true);

        return () => {
          cancelAnimationFrame(animationId);
          canvas.removeEventListener('mousemove', handleMouseMove);
          device.destroy();
        };
      } catch (err) {
        console.warn('[Travalo] WebGPU init failed, falling back to CSS:', err);
        setWebgpuError(true);
        setWebgpuSupported(false);
      }
    }

    initWebGPU();
  }, []);

  // CSS fallback styles
  const fallbackStyle = {
    background: `
      radial-gradient(ellipse 80% 50% at 50% 0%, #E8F5E9 0%, transparent 70%),
      radial-gradient(ellipse 60% 40% at 80% 20%, #C8E6C9 0%, transparent 60%),
      radial-gradient(ellipse 50% 30% at 20% 80%, #A5D6A7 0%, transparent 50%),
      #FAFAFA
    `,
    backgroundSize: '200% 200%',
    animation: reduced ? 'none' : 'meshShift 20s ease-in-out infinite alternate',
  };

  return (
    <div
      className={cn(
        'fixed inset-0 -z-10',
        'bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,#E8F5E9_0%,transparent_70%),radial-gradient(ellipse_60%_40%_at_80%_20%,#C8E6C9_0%,transparent_60%),radial-gradient(ellipse_50%_30%_at_20%_80%,#A5D6A7_0%,transparent_50%),#FAFAFA]',
        'bg-[size:200%_200%]',
        reduced ? '' : 'animate-meshShift',
        className
      )}
      style={!webgpuSupported && !webgpuError ? fallbackStyle : undefined}
      aria-hidden="true"
    >
      {webgpuSupported && (
        <canvas
          ref={canvasRef}
          className="w-full h-full"
          aria-hidden="true"
        />
      )}
      <style jsx global>{`
        @keyframes meshShift {
          0% { background-position: 0% 50%; }
          100% { background-position: 100% 50%; }
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-meshShift { animation: none !important; }
        }
      `}</style>
    </div>
  );
}
```

- [ ] **Step 8.3: Verify background component compiles**

```bash
pnpm tsc --noEmit
```
Expected: Exit code 0

---

### Task 9: API Route for Client-Side Rate Refresh

**Files:**
- Create: `src/app/api/rates/route.ts`

**Interfaces:**
- Consumes: `src/features/currency/api.ts`, `src/features/currency/storage.ts`
- Produces: `GET /api/rates` endpoint for client-side refresh

- [ ] **Step 9.1: Write `src/app/api/rates/route.ts`**

```ts
import { NextResponse } from 'next/server';
import { fetchRates } from '@/features/currency/api';
import { saveRates } from '@/features/currency/storage';

export async function GET() {
  try {
    const data = await fetchRates();
    // Save to localStorage via client-side postMessage would be ideal,
    // but we return the data for client to store
    return NextResponse.json(data);
  } catch (error) {
    console.error('[Travalo] Rate fetch failed:', error);
    return NextResponse.json(
      { error: 'Failed to fetch rates' },
      { status: 500 }
    );
  }
}
```

- [ ] **Step 9.2: Verify API route compiles**

```bash
pnpm tsc --noEmit
```
Expected: Exit code 0

---

### Task 10: Main Page — RSC Composition

**Files:**
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `fetchRates` from `src/features/currency/api`, `CurrencyConverter`, `WebGPUBackground`, `Navigation`, `Footer`
- Produces: Server-rendered page with rates, zero client JS for initial paint

- [ ] **Step 10.1: Write `src/app/page.tsx`**

```tsx
import { Metadata } from 'next';
import { fetchRates } from '@/features/currency/api';
import { CurrencyConverter } from '@/components/currency/CurrencyConverter';
import { WebGPUBackground } from '@/components/background/WebGPUBackground';
import { Navigation } from '@/components/layout/Navigation';
import { Footer } from '@/components/layout/Footer';

export const metadata: Metadata = {
  title: 'Travalo — Fast Currency Converter & Travel Companion',
  description: 'Instant, offline-capable currency conversion with live rates. Built for travelers.',
};

export default async function HomePage() {
  const rates = await fetchRates();

  return (
    <>
      <WebGPUBackground />
      <Navigation />
      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:py-20">
        <div className="w-full max-w-4xl">
          {/* Hero */}
          <div className="text-center mb-10 sm:mb-16">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-zinc-900 tracking-tight mb-4">
              Travalo
            </h1>
            <p className="text-lg sm:text-xl text-zinc-600 max-w-2xl mx-auto">
              Instant currency conversion with live rates. Works offline. Built for travelers.
            </p>
          </div>

          {/* Converter */}
          <CurrencyConverter initialRates={rates} />

          {/* Trust signal */}
          <p className="mt-8 text-center text-sm text-zinc-500">
            Rates from{' '}
            <a
              href="https://currencyfreaks.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 hover:underline font-medium"
            >
              CurrencyFreaks
            </a>{' '}
            • Updated hourly • Cached for offline use
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
```

- [ ] **Step 10.2: Verify page compiles**

```bash
pnpm tsc --noEmit
```
Expected: Exit code 0

---

### Task 11: SEO — Sitemap & Robots

**Files:**
- Create: `src/app/sitemap.ts`
- Create: `src/app/robots.ts`

**Interfaces:**
- Produces: Dynamic sitemap.xml and robots.txt

- [ ] **Step 11.1: Write `src/app/sitemap.ts`**

```ts
import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://travalo.app';

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
  ];
}
```

- [ ] **Step 11.2: Write `src/app/robots.ts`**

```ts
import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: 'https://travalo.app/sitemap.xml',
  };
}
```

- [ ] **Step 11.3: Verify SEO files compile**

```bash
pnpm tsc --noEmit
```
Expected: Exit code 0

---

### Task 12: Favicon & Manifest

**Files:**
- Create: `public/favicon.ico` (placeholder, replace with real)
- Create: `public/site.webmanifest`

**Interfaces:**
- Produces: PWA manifest, favicon

- [ ] **Step 12.1: Write `public/site.webmanifest`**

```json
{
  "name": "Travalo",
  "short_name": "Travalo",
  "description": "Fast currency converter for travelers",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#FAFAFA",
  "theme_color": "#059669",
  "icons": [
    {
      "src": "/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ]
}
```

- [ ] **Step 12.2: Generate placeholder icons**

```bash
# Create simple SVG icons as placeholders
mkdir -p public
cat > public/icon-192.svg << 'EOF'
<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192">
  <rect width="192" height="192" rx="32" fill="#059669"/>
  <text x="96" y="130" font-family="system-ui" font-size="80" font-weight="bold" fill="white" text-anchor="middle">T</text>
</svg>
EOF

cat > public/icon-512.svg << 'EOF'
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="64" fill="#059669"/>
  <text x="256" y="350" font-family="system-ui" font-size="220" font-weight="bold" fill="white" text-anchor="middle">T</text>
</svg>
EOF

# Convert to PNG if imagemagick available, otherwise keep SVG references
```

- [ ] **Step 12.3: Verify manifest compiles**

```bash
pnpm tsc --noEmit
```
Expected: Exit code 0

---

### Task 13: ESLint, TypeScript, Build Verification

**Files:**
- Create: `eslint.config.mjs`

**Interfaces:**
- Produces: Passing lint, type-check, and build

- [ ] **Step 13.1: Write `eslint.config.mjs`**

```js
import { defineConfig } from 'eslint/config';
import nextPlugin from '@next/eslint-plugin-next';

export default defineConfig([
  {
    plugins: {
      '@next/next': nextPlugin,
    },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs['core-web-vitals'].rules,
    },
  },
  {
    ignores: ['.next/', 'node_modules/', 'out/', 'build/', 'dist/'],
  },
]);
```

- [ ] **Step 13.2: Run full verification**

```bash
pnpm lint
pnpm tsc --noEmit
pnpm build
```

Expected: All three commands exit with code 0, no errors or warnings.

---

### Task 14: Git Commit & Vercel Deploy Preparation

**Files:**
- Modify: `README.md` (add deploy verification steps)

**Interfaces:**
- Produces: Clean Git history, verified production deploy

- [ ] **Step 14.1: Commit all changes**

```bash
git add .
git commit -m "feat: complete Travalo currency converter

- Next.js 15 App Router with RSC-by-default architecture
- Server-side rate fetching with CurrencyFreaks API + static fallback
- Client-side converter with instant conversion, swap, copy, quick amounts
- WebGPU background shader (vgpu) with CSS gradient fallback
- React Bits / dqnamo primitives: Pressable, MagneticButton, ScrambleText, FoilCard
- Emil Kowalski motion: spring physics, press states, tabular-nums, reduced-motion
- Offline resilience with localStorage caching and OfflineBadge
- SEO: metadata, sitemap, robots, PWA manifest
- Vercel config via vercel.ts
- Zero TypeScript/ESLint errors on build"
```

- [ ] **Step 14.2: Deploy to Vercel (manual verification)**

```bash
# If Vercel CLI installed:
vercel --prod

# Or push to GitHub and import in Vercel Dashboard
gh repo create travalo --public --source=. --remote=origin --push
```

- [ ] **Step 14.3: Verify production deployment**

Checklist:
- [ ] Production URL returns 200
- [ ] Page loads without spinners (SSR rates visible immediately)
- [ ] Converter works: input, swap, copy, quick amounts
- [ ] WebGPU background renders (or CSS fallback in unsupported browsers)
- [ ] Offline mode: disable network → converter works, badge appears
- [ ] `prefers-reduced-motion` → animations disabled
- [ ] Lighthouse Performance ≥ 95
- [ ] No console errors

---

## Plan Complete

**Saved to:** `docs/superpowers/plans/2026-11-29-travalo-implementation.md`

**Recommended execution:** **Native** (I implement every task in this session, then one fresh reviewer checks the whole branch). The tasks are tightly coupled through shared interfaces (types, utilities, config), and a single-context implementation ensures consistency across the React Bits primitives, motion config, and currency feature modules. A shipped mistake would cost a full re-review, but the spec is detailed enough that native execution with the final review gate is appropriate.
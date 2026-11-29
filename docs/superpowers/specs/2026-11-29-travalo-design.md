# Travalo — Design Specification

**Date:** 2026-11-29  
**Status:** Approved for implementation

---

## Intent & Why

Build a production-ready, ultra-fast currency converter named **Travalo** that feels like a premium travel companion. It must load instantly, work offline, animate with physical tactility, and deploy to Vercel with zero config. The codebase is structured to accept future modules (`/flights`, `/stays`) without refactoring.

---

## Goals

- **Instant perceived performance**: Server-rendered rates, zero loading spinners on first paint
- **Offline resilience**: `localStorage` cached rates + selections, subtle "Offline rate cached" badge
- **Emil Kowalski motion craft**: Spring physics (stiffness 500, damping 35), press states (`active:scale-[0.97]`), `tabular-nums` on all numbers, respects `prefers-reduced-motion`
- **WebGPU atmosphere**: `vgpu` shader background (<25 KB gzipped) with graceful CSS fallback
- **React Bits / dqnamo polish**: `ScrambleText`, `MagneticButton`, `FoilCard`, `Pressable` primitives owned in-repo
- **Clean architecture**: Feature directories, RSC-by-default, `"use client"` isolated to interactive leaves
- **Vercel-ready**: `vercel.ts` config, SEO metadata, `sitemap.ts`, `robots.ts`, strict TS/ESLint clean build

---

## Non-Goals

- User accounts, auth, or sync
- Historical rate charts
- Crypto currencies
- Server-side session state

---

## Anti-Goals (What Would Make This a Failure)

- Any loading spinner on initial page load
- Jittering digits during typing (missing `tabular-nums`)
- Sluggish ease-in-out transitions (>200ms perceived)
- `vgpu` blocking paint or failing silently without fallback
- `"use client"` leaking into layout/components that don't need it
- Build warnings or TypeScript errors on `next build`

---

## Constraints

- Node.js 22+ (Vercel default)
- Next.js 15 App Router, React 19
- Tailwind CSS v4 (CSS-first config)
- Bundle budget: <100 KB JS gzipped for the converter page
- `vgpu` + shader <25 KB gzipped
- Function size <4.5 MB (Vercel limit)

---

## Approaches Considered

| Approach | Verdict | Reason |
|----------|---------|--------|
| Single RSC page + client converter leaf (chosen) | ✅ | Best SSR + interactivity balance, minimal client JS |
| Split routes with route groups | ❌ | Premature for non-existent `/flights` |
| Full client-side SPA | ❌ | Loses SEO, SSR rates, edge caching |
| `next/font/local` with variable fonts | ❌ | Google Fonts via `next/font/google` is faster (CDN, preconnect) |

---

## Architecture & File Structure

```
travalo/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # RSC root, fonts, metadata, Navigation + Footer
│   │   ├── page.tsx                # RSC: fetches rates, renders Converter + WebGPUBackground
│   │   ├── globals.css             # Tailwind v4, CSS vars, @theme
│   │   ├── sitemap.ts              # Dynamic sitemap
│   │   ├── robots.ts               # Robots.txt
│   │   └── favicon.ico
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Navigation.tsx      # RSC: config-driven, "Currency" active, "Flights · Soon" pill
│   │   │   └── Footer.tsx
│   │   ├── ui/                     # React Bits / dqnamo primitives (ALL "use client")
│   │   │   ├── Pressable.tsx       # Shared spring press state
│   │   │   ├── MagneticButton.tsx  # Cursor-follow magnetism
│   │   │   ├── ScrambleText.tsx    # Number transition scramble
│   │   │   ├── FoilCard.tsx        # Subtle foil highlight on hover
│   │   │   └── index.ts
│   │   ├── currency/
│   │   │   ├── CurrencyConverter.tsx   # "use client": input, dropdowns, swap, copy, quick-amounts
│   │   │   ├── CurrencyDropdown.tsx
│   │   │   ├── QuickAmountChips.tsx
│   │   │   └── OfflineBadge.tsx
│   │   └── background/
│   │       └── WebGPUBackground.tsx    # "use client": vgpu canvas + CSS fallback
│   ├── features/
│   │   └── currency/
│   │       ├── types.ts            # Currency, RateResponse, ConverterState
│   │       ├── currencies.ts       # Static currency list with flags, ISO codes
│   │       ├── api.ts              # Server fetch with fallback, caching
│   │       ├── storage.ts          # localStorage offline cache
│   │       └── utils.ts            # Format, convert, validate
│   ├── lib/
│   │   ├── clsx.ts                 # clsx + tailwind-merge helper
│   │   └── motion.ts               # Shared spring config, reduced-motion guard
│   └── config/
│       └── navigation.ts           # Nav items: [{ href, label, active, soon }]
├── public/
│   └── shaders/
│       └── mesh.wgsl               # vgpu shader source
├── vercel.ts                       # Vercel config (replaces vercel.json)
├── package.json
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
├── .gitignore
├── README.md
└── docs/superpowers/specs/2026-11-29-travalo-design.md
```

---

## Data Flow

```
Server (RSC page.tsx)
  └─ fetchRates() ──► open-rates.currencyfreaks.com (revalidate: 3600)
        │
        ├─ Success → rates + timestamp passed to CurrencyConverter
        └─ Failure → static fallback dict (embedded) passed to CurrencyConverter

Client (CurrencyConverter "use client")
  ├─ Hydrates with server rates
  ├─ Subscribes to localStorage for offline cache
  ├─ On mount: if navigator.onLine === false → show OfflineBadge
  ├─ On rate fetch failure (client refresh): read localStorage → show OfflineBadge
  └─ All conversions: pure JS, zero latency, tabular-nums
```

---

## Currency List (MVP)

| Code | Name | Flag | Symbol |
|------|------|------|--------|
| USD | US Dollar | 🇺🇸 | $ |
| EUR | Euro | 🇪🇺 | € |
| GBP | British Pound | 🇬🇧 | £ |
| JPY | Japanese Yen | 🇯🇵 | ¥ |
| AED | UAE Dirham | 🇦🇪 | د.إ |
| CHF | Swiss Franc | 🇨🇭 | CHF |
| CAD | Canadian Dollar | 🇨🇦 | CA$ |
| AUD | Australian Dollar | 🇦🇺 | A$ |
| SGD | Singapore Dollar | 🇸🇬 | S$ |
| CNY | Chinese Yuan | 🇨🇳 | ¥ |
| INR | Indian Rupee | 🇮🇳 | ₹ |
| KRW | Korean Won | 🇰🇷 | ₩ |
| BRL | Brazilian Real | 🇧🇷 | R$ |
| MXN | Mexican Peso | 🇲🇽 | MX$ |
| ZAR | South African Rand | 🇿🇦 | R |

Extensible via `src/features/currency/currencies.ts`.

---

## vgpu Shader Specification

- **Effect**: Subtle reactive gradient mesh (2-3 layered noise gradients)
- **Uniforms**: `uTime`, `uMouse`, `uResolution`
- **Interaction**: Mouse/touch position gently distorts mesh center
- **Performance**: <2 ms/frame on integrated GPU, ~15 KB gzipped WGSL
- **Fallback**: CSS `background: linear-gradient(...)` with same color stops, animated via `@keyframes`

---

## Motion Spec (Emil Kowalski)

| Interaction | Spring Config | Duration | Press State |
|-------------|---------------|----------|-------------|
| Swap button rotate | `stiffness: 500, damping: 35` | ~180ms | `scale: 0.97` |
| Copy button morph | `stiffness: 500, damping: 30` | ~150ms | `scale: 0.97` |
| Dropdown open | `stiffness: 400, damping: 30` | ~200ms | — |
| Quick-amount chip press | `stiffness: 600, damping: 40` | ~120ms | `scale: 0.95` |
| ScrambleText transition | `stiffness: 300, damping: 25` | ~300ms | — |
| FoilCard shimmer | `stiffness: 200, damping: 20` | ~400ms | — |

All wrapped in `useReducedMotion()` guard → instant `transition: none` when `prefers-reduced-motion: reduce`.

---

## SEO & Metadata

- **Title**: `Travalo — Fast Currency Converter & Travel Companion`
- **Description**: `Instant, offline-capable currency conversion with live rates. Built for travelers.`
- **OG Image**: `/og.png` (generated at build time via `next/og` or static)
- **Sitemap**: `/sitemap.xml` (dynamic, includes only `/`)
- **Robots**: Allow all, no crawl-delay

---

## Vercel Configuration (`vercel.ts`)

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

---

## Acceptance Criteria

1. `pnpm install && pnpm build` → **zero TypeScript errors, zero ESLint warnings**
2. `pnpm dev` → page loads in <500 ms locally, no hydration mismatch
3. Vercel deploy → **production URL returns 200, Lighthouse Performance ≥ 95**
4. Offline test: disable network → converter works, `OfflineBadge` visible
5. `prefers-reduced-motion` → all animations disabled instantly
6. WebGPU unsupported browser → CSS fallback renders, no console errors
7. Quick-amount chips → update both input and output instantly
8. Swap button → rotates 180°, exchanges currencies, recalculates
9. Copy button → morphs to checkmark, `sonner` toast "Copied!", reverts in 2s
10. ScrambleText → smoothly transitions converted amount on rate/input change

---

## What's Left to the Builder

- Exact `mesh.wgsl` shader code (port from `vgpu` examples)
- `og.png` generation (can use Vercel OG Image API or static placeholder)
- `sonner` toast positioning (top-right, offset from nav)
- Flag rendering: use `flag-icons` CSS or inline SVG (bundle size trade-off)
- CurrencyFreaks API key handling (env var `CURRENCYFREAKS_API_KEY`, optional)

---

**Approved by:** Human partner  
**Next step:** Invoke `superpowers:writing-plans` → generate implementation plan → execute.
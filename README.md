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

## Production Verification Checklist

After deploying to Vercel, verify:

- [ ] Production URL returns 200
- [ ] Page loads without spinners (SSR rates visible immediately)
- [ ] Converter works: input, swap, copy, quick amounts
- [ ] WebGPU background renders (or CSS fallback in unsupported browsers)
- [ ] Offline mode: disable network → converter works, badge appears
- [ ] `prefers-reduced-motion` → animations disabled
- [ ] Lighthouse Performance ≥ 95
- [ ] No console errors

## License

MIT
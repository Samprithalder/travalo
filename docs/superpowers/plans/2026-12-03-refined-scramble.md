# Refined Scramble Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the overly fast 300ms scramble with a polished ~700ms staged scramble that settles left to right while preserving the existing visual identity.

**Architecture:** Put the deterministic animation timeline in a pure helper so its formatting, settling order, and final-value behavior can be tested with Node's built-in test runner. Keep React responsible only for elapsed-time frames, interruption handling, reduced motion, and reserved text width.

**Tech Stack:** React 19, TypeScript, Motion for React (already installed), Node 26 built-in tests, Next.js 15.

**Spec:** `docs/superpowers/specs/2026-12-03-refined-scramble-design.md`

## Global Constraints

- Keep the original digit-scramble identity; no odometer, numeric count-up, slot-machine reels, or new animation dependency.
- Target approximately 700ms total duration with a brief initial scramble and left-to-right settling.
- Commas, decimal points, minus signs, and other target formatting characters never scramble.
- Rapid updates must continue from the currently displayed text and always finish on the latest target.
- `prefers-reduced-motion` must produce instant updates.
- Do not change conversion logic or unrelated interface animations.
- Do not run `pnpm build` while the development server is live.

## Review Focus

- **Rapid typing or repeated swaps:** the latest target must win; covered by the interrupted-animation browser check in Task 1, Step 7.
- **Different digit counts and grouped decimals:** target punctuation stays fixed and the exact final string is returned; covered by unit tests in Task 1, Step 1.
- **Slow frames or background tabs:** elapsed wall-clock time, not frame count, determines completion; covered by the large-elapsed unit test in Task 1, Step 1.
- **Reduced-motion users:** no random intermediate text; covered by the emulated-media browser check in Task 1, Step 7.
- **Unmount during a frame:** no stale frame may update state after cleanup; covered by the navigation-during-animation browser check in Task 1, Step 7.

---

### Task 1: Tested staged scramble and React integration

**Files:**
- Create: `src/components/ui/scramble.ts`
- Create: `tests/scramble.test.mjs`
- Modify: `src/components/ui/ScrambleText.tsx`
- Modify: `src/components/currency/CurrencyConverter.tsx:309-314`

**Interfaces:**
- Consumes: existing `ScrambleTextProps` with `value: string`, optional `className`, `duration`, and `scrambleDuration`.
- Produces: `renderScrambleFrame(options: { from: string; to: string; elapsed: number; duration?: number; scrambleDuration?: number; random?: () => number }): string` from `src/components/ui/scramble.ts`.

- [ ] **Step 1: Write failing timeline tests**

Create `tests/scramble.test.mjs` using `node:test` and `node:assert/strict`, importing `renderScrambleFrame` from `../src/components/ui/scramble.ts`. Pin these behaviors:

- `returns the starting text at elapsed zero`: `from: '91.79'`, `to: '229.45'`, `elapsed: 0` returns `'91.79'`.
- `keeps target formatting fixed and settles left to right`: with `from: '0000'`, `to: '1234'`, default timings, and `random: () => 0.999`, samples at 180ms, 440ms, and 699ms show progressively more target prefixes; samples at 699ms and 700ms end with `'1234'` at 700ms. At no sample may a non-digit appear in `to` at a different index.
- `preserves decimal and grouping punctuation`: with `from: '0.00'`, `to: '1,234.50'`, and `random: () => 0`, every intermediate sample has `','` at index 1 and `'.'` at index 5, and the 700ms sample is exactly `'1,234.50'`.
- `handles empty and shorter targets`: empty-to-value and value-to-empty animations finish on the exact target at their configured duration.
- `uses wall-clock completion`: any sample at or beyond `duration` returns `to` exactly, including a single very large elapsed value.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test tests/scramble.test.mjs`
Expected: FAIL because `src/components/ui/scramble.ts` does not exist.

- [ ] **Step 3: Implement the pure scramble timeline**

Create `renderScrambleFrame` with defaults `duration = 700` and `scrambleDuration = 180`. Return `from` at elapsed zero and `to` at or after the total duration. Between those points, retain target non-digit characters in place, generate only random digits for unresolved numeric positions using the injected `random` function, and assign monotonically increasing settle times from left to right across the 180–700ms window. Support differing input lengths without throwing or retaining trailing characters after completion.

- [ ] **Step 4: Run the timeline tests to verify they pass**

Run: `node --test tests/scramble.test.mjs`
Expected: all tests PASS.

- [ ] **Step 5: Integrate elapsed-time frames into `ScrambleText`**

Replace the 16ms `setTimeout` loop with `requestAnimationFrame`. Measure elapsed time from the first frame timestamp, store the latest rendered string in a ref, and start every new animation from that ref. Cancel the outstanding frame on every effect cleanup and unmount. Keep the rendered string and ref synchronized, finish with the exact target, and reserve `Math.max(from.length, to.length)` in `ch` units for the duration of each animation.

Remove the whole-value opacity animation and unused Motion/spring imports. Set component defaults to 700ms/180ms and remove the explicit timing props from `CurrencyConverter` so it consumes those defaults. Keep instant rendering and appropriate width updates when reduced motion is requested.

- [ ] **Step 6: Run static and unit verification**

Run: `node --test tests/scramble.test.mjs && pnpm exec tsc --noEmit`
Expected: all tests PASS and TypeScript exits 0 with no diagnostics.

- [ ] **Step 7: Verify the complete animation in Chromium**

With `pnpm dev` running, use the existing CDP approach against `http://localhost:3000`:

- Change the amount from `1` to `250`; sample the converted amount for at least 1200ms. Confirm intermediate random digits, a left-to-right settle, stable target punctuation, constant reserved width, and an exact unchanged final value after approximately 700ms.
- Start another conversion and interrupt it after roughly 100ms with a new amount. Confirm it continues from the visible text and finishes on the latest result, never the interrupted target.
- Emulate `prefers-reduced-motion: reduce`, repeat a conversion, and confirm the final value appears without random intermediate frames.
- Navigate away during an active scramble and confirm no React state-update or uncaught runtime errors appear in the console.

Expected: all four checks pass with no hydration or console errors.

- [ ] **Step 8: Verify a production build**

Stop the running Next development process by PID rather than a self-matching `pkill`, remove `.next`, then run `pnpm build`. Restart `pnpm dev` afterward and confirm `http://localhost:3000/` returns HTTP 200.
Expected: build succeeds with all existing routes and local development returns 200.

- [ ] **Step 9: Commit the implementation**

```bash
git add src/components/ui/scramble.ts src/components/ui/ScrambleText.tsx src/components/currency/CurrencyConverter.tsx tests/scramble.test.mjs
git commit -m "refine: stage currency scramble with smoother digit settling"
```

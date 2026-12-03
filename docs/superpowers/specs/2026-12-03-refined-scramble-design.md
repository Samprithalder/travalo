# Refined Scramble Motion Design

## Intent
Keep Travalo's original digit-scramble identity, but make the converted amount easier to follow. The current 300ms animation feels too fast; this change slows and choreographs the scramble without returning to the rejected odometer/count-up style.

## Goals
- Run the complete animation in roughly 700ms.
- Begin with a short, restrained scramble and resolve digits progressively from left to right.
- Keep commas, decimal points, minus signs, and other formatting stable throughout.
- Avoid whole-value opacity flashes, layout shifts, and random changes after a digit has settled.
- Handle rapid typing and currency swaps by continuing from the currently displayed value rather than jumping back to an older value.
- Preserve instant updates when `prefers-reduced-motion` is enabled.

## Non-goals
- No odometer, numeric count-up, slot-machine reels, or changes to conversion logic.
- No broad redesign of the other interface animations in this change.
- No new animation dependency.

## Anti-goals
The result must not feel sluggish, obscure the final value for too long, produce misleading punctuation, or make routine typing visually exhausting.

## Approaches
1. **Refined staged scramble — selected.** Approximately 700ms, with a brief scramble followed by a left-to-right resolve. This best preserves the existing character while improving readability.
2. **Subtle scramble.** Approximately 500ms with fewer random updates. Calmer, but less expressive and still relatively quick.
3. **Long slot-machine scramble.** Approximately 1000ms with an extended roll. More expressive, but too distracting for a frequently updated converter.

The user selected approach 1.

## Implementation direction
Rework only `ScrambleText` and its converter configuration. Use `requestAnimationFrame` with elapsed wall-clock time rather than assuming each timer callback advances exactly 16ms. Separate the animation into a short scramble phase and a staggered settling phase. Each character gets a deterministic settle time; after that time, display its final character. Stable formatting characters never scramble.

Keep the latest displayed text in a ref so an interrupted animation starts from what the user can currently see. Cancel the previous frame on updates and unmount, and always finish on the exact target string. Use a fixed minimum width based on the wider of the starting and target strings to reduce horizontal movement while digits resolve.

Keep the existing component API where practical. The converter will use the refined defaults rather than maintaining separate animation tuning.

## Builder discretion
Exact phase durations and per-character stagger may be adjusted slightly during browser verification, provided the complete animation remains near 700ms and the final value is promptly readable.

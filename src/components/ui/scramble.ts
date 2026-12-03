interface ScrambleFrameOptions {
  from: string;
  to: string;
  elapsed: number;
  duration?: number;
  scrambleDuration?: number;
  random?: () => number;
}

const DIGIT = /\d/;

export function renderScrambleFrame({
  from,
  to,
  elapsed,
  duration = 700,
  scrambleDuration = 180,
  random = Math.random,
}: ScrambleFrameOptions): string {
  if (elapsed <= 0) return from;
  if (elapsed >= duration) return to;

  const length = Math.max(from.length, to.length);
  if (length === 0) return '';

  const scrambleWindow = Math.min(Math.max(scrambleDuration, 0), duration);
  const settleWindow = duration - scrambleWindow;
  let result = '';

  for (let index = 0; index < length; index += 1) {
    const fromChar = from[index] ?? '';
    const toChar = to[index] ?? '';

    // Target punctuation is anchored immediately so the number's format
    // remains readable while its digits resolve.
    if (toChar && !DIGIT.test(toChar)) {
      result += toChar;
      continue;
    }

    const settleAt = scrambleWindow + ((index + 1) / length) * settleWindow;
    if (elapsed >= settleAt) {
      result += toChar;
      continue;
    }

    if (DIGIT.test(toChar) || DIGIT.test(fromChar)) {
      result += Math.floor(random() * 10);
    } else {
      result += fromChar;
    }
  }

  return result;
}

/** Lightweight, dependency-free text utilities used by the heuristics. */

/** Split into words (letters/apostrophes), lowercased copy returned separately. */
export function words(text: string): string[] {
  return text.match(/[A-Za-z']+/g) ?? [];
}

/** Naive sentence splitter on terminal punctuation and line breaks. */
export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export function mean(xs: number[]): number {
  if (xs.length === 0) return 0;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

export function variance(xs: number[]): number {
  if (xs.length === 0) return 0;
  const m = mean(xs);
  return mean(xs.map((x) => (x - m) ** 2));
}

/** Clamp to [min, max]. */
export function clamp(x: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, x));
}

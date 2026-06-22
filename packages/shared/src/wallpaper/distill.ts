import type { MoodVector, SmileAnalysis } from '../types';

const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

/**
 * Derive a short, evocative phrase to feature on the wallpaper — NOT the literal
 * entry text. Captures the distilled meaning/feeling:
 * - poems: prefer the model's multi-word mood label (e.g. "Hopeful Serenity"),
 *   else the strongest imagery tags ("Bird · Soul").
 * - pages: the single mood label word ("Content").
 */
export function distillPhrase(mood: MoodVector, smile?: SmileAnalysis): string {
  if (smile) {
    if (mood.label.includes(' ')) return titleCase(mood.label);
    if (smile.imageryTags.length) {
      return titleCase(smile.imageryTags.slice(0, 2).join(' · '));
    }
  }
  return titleCase(mood.label);
}

/** Which symbolic motif family best fits the analysis (drives the art layer). */
export type Motif = 'water' | 'light' | 'night' | 'nature' | 'energy' | 'calm';

const MOTIF_WORDS: Record<Exclude<Motif, 'energy' | 'calm'>, string[]> = {
  water: ['ocean', 'sea', 'wave', 'waves', 'water', 'river', 'tide', 'rain', 'lake', 'flow', 'current', 'mist'],
  light: ['sun', 'light', 'dawn', 'glow', 'gold', 'fire', 'flame', 'warm', 'bright', 'morning', 'ember'],
  night: ['night', 'dark', 'shadow', 'moon', 'star', 'stars', 'sky', 'cosmos', 'void', 'dusk', 'silence'],
  nature: ['tree', 'forest', 'leaf', 'leaves', 'earth', 'mountain', 'field', 'grass', 'root', 'bloom', 'flower'],
};

/** Pick a motif from poem imagery tags, falling back to mood for prose. */
export function pickMotif(mood: MoodVector, smile?: SmileAnalysis): Motif {
  if (smile?.imageryTags.length) {
    const tags = smile.imageryTags.map((t) => t.toLowerCase());
    for (const family of ['water', 'light', 'night', 'nature'] as const) {
      if (tags.some((t) => MOTIF_WORDS[family].some((w) => t.includes(w)))) return family;
    }
  }
  // Mood-based fallback.
  if (mood.arousal > 0.66) return 'energy';
  if (mood.arousal < 0.34) return 'calm';
  if (mood.valence > 0.25) return 'light';
  if (mood.valence < -0.25) return 'night';
  return 'water';
}

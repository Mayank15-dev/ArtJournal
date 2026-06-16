import type { Analysis, DesignTokens, MoodVector } from '../types';
import { clamp } from '../analysis/text';

/** HSL (h:0-360, s/l:0-1) → #rrggbb. */
export function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0,
    g = 0,
    b = 0;
  if (hp < 1) [r, g, b] = [c, x, 0];
  else if (hp < 2) [r, g, b] = [x, c, 0];
  else if (hp < 3) [r, g, b] = [0, c, x];
  else if (hp < 4) [r, g, b] = [0, x, c];
  else if (hp < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const m = l - c / 2;
  const to = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

export const WALLPAPER_PRESETS = ['serif-quiet', 'mono-stark', 'sans-soft', 'display-bold'] as const;
export type WallpaperPreset = (typeof WALLPAPER_PRESETS)[number];

const PRESET_FONTS: Record<WallpaperPreset, string> = {
  'serif-quiet': 'PlayfairDisplay',
  'mono-stark': 'JetBrainsMono',
  'sans-soft': 'Inter',
  'display-bold': 'Archivo',
};

/**
 * Map analysis → design tokens. Pure + deterministic so the same entry always
 * yields the same wallpaper. `preset` lets the user pick a template; the mood
 * still drives palette, weight, case, and scale.
 */
export function moodToTokens(mood: MoodVector, preset: WallpaperPreset = 'serif-quiet'): DesignTokens {
  // Hue: negative valence → cool (blue/indigo ~230), positive → warm (amber ~40).
  const hue = 230 - (mood.valence + 1) * 95; // valence -1→230, +1→40
  // Saturation rises with arousal; muted when calm.
  const sat = clamp(0.25 + mood.arousal * 0.5, 0.2, 0.85);
  // Dark, moody backgrounds for low valence; lighter/airier for high.
  const bgL = clamp(0.16 + (mood.valence + 1) * 0.12, 0.12, 0.46);

  const background: [string, string] = [
    hslToHex(hue, sat, bgL),
    hslToHex(hue + 18, sat * 0.9, clamp(bgL - 0.07, 0.06, 0.5)),
  ];
  const textColor = bgL > 0.38 ? '#15110d' : '#f6f1e7';
  const accentColor = hslToHex(hue + 160, clamp(sat + 0.15, 0, 1), 0.6);

  const fontWeight: DesignTokens['fontWeight'] =
    mood.intensity > 0.7 ? 'bold' : mood.intensity > 0.45 ? 'medium' : mood.arousal < 0.35 ? 'light' : 'regular';

  // High arousal/intensity shouts (uppercase); calm + low valence whispers (lowercase).
  const textTransform: DesignTokens['textTransform'] =
    mood.arousal > 0.72 && mood.intensity > 0.6
      ? 'uppercase'
      : mood.arousal < 0.32
        ? 'lowercase'
        : 'none';

  return {
    background,
    textColor,
    accentColor,
    fontFamily: PRESET_FONTS[preset],
    fontWeight,
    textTransform,
    scale: clamp(0.9 + mood.intensity * 0.5, 0.85, 1.5),
    lineHeight: clamp(1.5 - mood.arousal * 0.4, 1.05, 1.6),
    preset,
  };
}

/** Convenience: derive tokens straight from a full Analysis record. */
export function analysisToTokens(analysis: Analysis, preset?: WallpaperPreset): DesignTokens {
  return moodToTokens(analysis.mood, preset);
}

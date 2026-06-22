import { z } from 'zod';
import type { MoodVector, SmileAnalysis } from '../types';
import { moodToTokens } from './tokens';
import { distillPhrase, pickMotif } from './distill';

/**
 * Curated, characterful fonts the art-director model can choose from. Each key
 * maps to a bundled @expo-google-fonts family registered with Skia on the
 * client. Descriptions guide the model's emotional choice.
 */
export const FONT_OPTIONS = [
  { key: 'serif-elegant', family: 'Playfair', desc: 'elegant high-contrast serif — literary, refined, wistful' },
  { key: 'serif-drama', family: 'DMSerif', desc: 'dramatic display serif — bold, romantic, declarative' },
  { key: 'sans-clean', family: 'Inter', desc: 'clean humanist sans — calm, modern, neutral, clear' },
  { key: 'display-bold', family: 'Anton', desc: 'condensed brutalist display — loud, urgent, intense' },
  { key: 'mono', family: 'SpaceMono', desc: 'typewriter monospace — detached, analytical, lonely' },
  { key: 'script', family: 'Caveat', desc: 'handwritten script — intimate, tender, personal' },
] as const;

export type FontKey = (typeof FONT_OPTIONS)[number]['key'];
export const FONT_KEYS = FONT_OPTIONS.map((f) => f.key) as [FontKey, ...FontKey[]];

export const MOTIF_OPTIONS = [
  { key: 'water', desc: 'flowing wave bands — calm, sadness, longing, fluidity' },
  { key: 'light', desc: 'warm radial glow — hope, joy, warmth, dawn' },
  { key: 'night', desc: 'scattered stars on depth — solitude, mystery, the cosmic' },
  { key: 'nature', desc: 'horizon silhouette — grounding, growth, earthiness' },
  { key: 'energy', desc: 'diagonal streaks — tension, excitement, anger, drive' },
  { key: 'calm', desc: 'soft horizontal bands — stillness, peace, neutrality' },
] as const;

export type MotifKey = (typeof MOTIF_OPTIONS)[number]['key'];
const MOTIF_KEYS = MOTIF_OPTIONS.map((m) => m.key) as [MotifKey, ...MotifKey[]];

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'must be a #rrggbb hex color');

/** The art-director's design for one wallpaper. */
export const wallpaperDesignSchema = z.object({
  /** An original, evocative short line the model writes (not copied text). */
  phrase: z.string().min(1).max(90),
  palette: z.object({
    bg: z.tuple([hex, hex]).describe('background gradient stops, deep enough for legible text'),
    accent: hex.describe('accent for motif/particles'),
    text: hex.describe('phrase color — MUST contrast strongly with bg'),
  }),
  fontKey: z.enum(FONT_KEYS),
  textCase: z.enum(['none', 'upper', 'lower']),
  motif: z.enum(MOTIF_KEYS),
  align: z.enum(['center', 'lower', 'upper']),
  scale: z.number().min(0.7).max(1.6),
  /** 0 = still/minimal, 1 = dense/energetic — drives particles + grain. */
  energy: z.number().min(0).max(1),
});

export type WallpaperDesign = z.infer<typeof wallpaperDesignSchema>;

export const WALLPAPER_DESIGN_SYSTEM_PROMPT = `You are an award-winning typographic poster designer. Given a personal journal entry, design ONE phone wallpaper that expresses the deeper MEANING and EMOTION of the writing — not a literal transcription.

Return a design as a JSON object:
- phrase: write an ORIGINAL, short, evocative line (max ~8 words) that distills the entry's feeling. Do NOT copy the user's sentences. It can be poetic or a single resonant phrase.
- palette: choose colors that emotionally fit the entry. bg = two hex stops for a gradient (rich, not washed out). text = a hex that is clearly legible on that bg (strong contrast). accent = a hex for accents.
- fontKey: pick ONE font whose character matches the tone (options below).
- textCase: none | upper | lower (choose for effect).
- motif: pick ONE symbolic background motif (options below).
- align: where the phrase sits (center | lower | upper).
- scale: 0.7–1.6 type size emphasis.
- energy: 0 (calm/minimal) to 1 (dense/turbulent).

FONTS:
${FONT_OPTIONS.map((f) => `- ${f.key}: ${f.desc}`).join('\n')}

MOTIFS:
${MOTIF_OPTIONS.map((m) => `- ${m.key}: ${m.desc}`).join('\n')}

Be tasteful and intentional. Prioritise legibility (text vs bg contrast). Return only the object.`;

/**
 * Deterministic non-AI design from on-device mood — the fallback when cloud
 * design is disabled (kill-switch) or the model returns invalid output (R3).
 */
export function heuristicDesign(mood: MoodVector, smile?: SmileAnalysis): WallpaperDesign {
  const t = moodToTokens(mood);
  const fontKey: FontKey =
    mood.arousal > 0.66
      ? 'display-bold'
      : mood.valence < -0.2
        ? 'serif-elegant'
        : mood.arousal < 0.34
          ? 'mono'
          : 'sans-clean';
  return {
    phrase: distillPhrase(mood, smile),
    palette: { bg: t.background, accent: t.accentColor, text: t.textColor },
    fontKey,
    textCase: t.textTransform === 'uppercase' ? 'upper' : t.textTransform === 'lowercase' ? 'lower' : 'none',
    motif: pickMotif(mood, smile),
    align: 'lower',
    scale: Math.min(1.4, Math.max(0.8, 0.9 + mood.intensity * 0.4)),
    energy: mood.arousal,
  };
}

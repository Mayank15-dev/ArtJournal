import type { MoodVector, SmileAnalysis } from '../types';

/** Color-mood words from the mood vector when no SMILE palette is available. */
function moodPaletteWords(mood: MoodVector): string[] {
  const warm = mood.valence >= 0.25;
  const cool = mood.valence <= -0.25;
  if (warm) return ['warm amber', 'golden', 'soft rose'];
  if (cool) return ['deep indigo', 'muted teal', 'cold slate'];
  return ['muted earth tones', 'soft grey-blue'];
}

/** An abstract scene for prose entries (no concrete imagery tags). */
function moodScene(mood: MoodVector): string {
  if (mood.valence >= 0.25 && mood.arousal >= 0.6) return 'sunlit expanse, blossoming light, uplifting horizon';
  if (mood.valence >= 0.25) return 'calm dawn over still water, gentle warmth';
  if (mood.valence <= -0.25 && mood.arousal >= 0.6) return 'turbulent stormy sky, restless dark sea';
  if (mood.valence <= -0.25) return 'lonely misty landscape at dusk, quiet melancholy';
  if (mood.arousal >= 0.6) return 'charged abstract energy, swirling motion';
  return 'soft minimal fog, tranquil emptiness';
}

/**
 * Build a FLUX text-to-image prompt from the analysis (heuristic — no LLM).
 * Produces an atmospheric, emotional scene; typography is composited later in
 * Skia, so the image must contain NO text (negative prompt enforces this).
 */
export function buildImagePrompt(
  mood: MoodVector,
  smile?: SmileAnalysis,
): { prompt: string; negativePrompt: string } {
  const tone = mood.tone.slice(0, 3);
  const imagery = smile?.imageryTags.slice(0, 4) ?? [];
  const palette = smile?.paletteKeywords?.slice(0, 3) ?? moodPaletteWords(mood);

  const energy =
    mood.arousal > 0.66
      ? 'turbulent, dynamic, intense'
      : mood.arousal < 0.34
        ? 'still, serene, minimal'
        : 'gentle, flowing';
  const warmth =
    mood.valence > 0.25
      ? 'warm, luminous, hopeful'
      : mood.valence < -0.25
        ? 'cool, somber, shadowed'
        : 'muted, neutral';

  const subject = imagery.length ? imagery.join(', ') : moodScene(mood);

  const prompt = [
    'Ethereal abstract atmospheric scene',
    subject,
    [warmth, energy, ...tone].filter(Boolean).join(', '),
    palette.length ? `color palette: ${palette.join(', ')}` : '',
    'dreamlike emotional mood, soft volumetric light, painterly, cinematic depth, vertical phone wallpaper composition, highly detailed, no text',
  ]
    .filter(Boolean)
    .join('. ');

  const negativePrompt =
    'text, words, letters, typography, watermark, signature, logo, frame, border, human faces, low quality, blurry, deformed, ugly, jpeg artifacts';

  return { prompt, negativePrompt };
}

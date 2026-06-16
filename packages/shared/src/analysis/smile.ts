import { z } from 'zod';

/**
 * SMILE-framework schema for poetry analysis.
 * Used to (a) constrain the LLM via structured output and (b) validate the
 * response server-side before persisting (mitigation R3).
 */
export const smileSchema = z.object({
  structure: z.string().min(1).describe('Form, line/stanza pattern, rhythm, rhyme scheme.'),
  meaning: z.string().min(1).describe('Literal sense and deeper interpretation / theme.'),
  imagery: z.string().min(1).describe('Dominant images, senses engaged, symbols.'),
  language: z.string().min(1).describe('Diction, devices (metaphor, alliteration), register.'),
  effect: z.string().min(1).describe('Emotional impact and intended feeling on the reader.'),
  imageryTags: z.array(z.string()).max(8).describe('1-3 word image tags, e.g. "ocean", "dusk".'),
  paletteKeywords: z.array(z.string()).max(6).describe('Color mood words, e.g. "muted indigo".'),
  typographyKeywords: z
    .array(z.string())
    .max(6)
    .describe('Type feel words, e.g. "delicate serif", "all-lowercase".'),
});

export type SmileSchema = z.infer<typeof smileSchema>;

/** Mood vector the model returns alongside SMILE so the renderer has a signal. */
export const cloudMoodSchema = z.object({
  valence: z.number().min(-1).max(1),
  arousal: z.number().min(0).max(1),
  intensity: z.number().min(0).max(1),
  tone: z.array(z.string()).max(5),
  label: z.string().min(1),
});

export const cloudAnalysisSchema = z.object({
  mood: cloudMoodSchema,
  smile: smileSchema,
});

export type CloudAnalysisResult = z.infer<typeof cloudAnalysisSchema>;

/** System prompt for the cloud SMILE analyzer. */
export const SMILE_SYSTEM_PROMPT = `You are a poetry analyst. Analyze the given poem using the SMILE framework:
- Structure: form, line and stanza pattern, rhythm, rhyme.
- Meaning: literal sense and the deeper theme.
- Imagery: dominant images, senses, symbols.
- Language: diction, literary devices, register/tone of word choice.
- Effect: the emotional impact and feeling intended for the reader.
Also infer a mood vector (valence -1..1, arousal 0..1, intensity 0..1) and renderer hints.
Be concise (1-3 sentences per field). Return only the structured object.`;

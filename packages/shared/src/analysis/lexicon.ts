/**
 * Compact valence lexicon (AFINN-style, scores -5..+5).
 *
 * This is a curated subset chosen to span the emotional range with common
 * journaling vocabulary. For production, swap in full AFINN-165 (or a richer
 * model) — the heuristics below read from VALENCE without other changes.
 */
export const VALENCE: Readonly<Record<string, number>> = {
  // strong negative
  hate: -4, hated: -4, hopeless: -4, despair: -4, terrified: -4, devastated: -4,
  worthless: -4, agony: -4, miserable: -4, grief: -4,
  // negative
  sad: -3, angry: -3, anxious: -3, afraid: -3, scared: -3, lonely: -3,
  broken: -3, lost: -3, tired: -2, exhausted: -3, hurt: -3, cry: -3, crying: -3,
  fear: -3, pain: -3, dark: -2, cold: -2, empty: -3, numb: -3, ache: -2,
  worried: -2, stressed: -3, doubt: -2, regret: -3, guilt: -3, shame: -3,
  failure: -3, fail: -3, weak: -2, heavy: -2, struggle: -2, hard: -1,
  difficult: -1, nervous: -2, restless: -2, gloomy: -3, bitter: -2,
  // mild negative
  unsure: -1, quiet: -1, slow: -1, grey: -1, gray: -1, rain: -1, fade: -1,
  // neutral-ish positive
  okay: 1, fine: 1, calm: 2, still: 1, soft: 1, gentle: 2, quietly: 1,
  // positive
  good: 2, happy: 3, glad: 2, hope: 3, hopeful: 3, grateful: 3, thankful: 3,
  love: 3, loved: 3, loving: 3, joy: 3, peace: 3, peaceful: 3, warm: 2,
  bright: 2, light: 2, smile: 2, smiling: 2, laugh: 3, laughing: 3,
  beautiful: 3, gorgeous: 3, kind: 2, free: 2, alive: 3,
  excited: 3, excitement: 3, wonderful: 4, amazing: 4, brilliant: 3,
  delighted: 4, blissful: 4, radiant: 4, serene: 3, content: 2, safe: 2,
  strong: 2, proud: 3, confident: 3, energized: 3, vibrant: 3, glow: 2,
  // strong positive
  ecstatic: 5, euphoric: 5, overjoyed: 5, thrilled: 4, elated: 5,
};

/**
 * Words that signal high physiological arousal regardless of valence sign.
 * Used to lift the arousal axis (e.g. "rage" and "ecstatic" are both intense).
 */
export const HIGH_AROUSAL = new Set<string>([
  'terrified', 'devastated', 'agony', 'rage', 'furious', 'panic', 'thrilled',
  'ecstatic', 'euphoric', 'overjoyed', 'elated', 'excited', 'excitement',
  'amazing', 'screaming', 'racing', 'pounding', 'electric', 'wild', 'burning',
]);

export const LOW_AROUSAL = new Set<string>([
  'calm', 'still', 'quiet', 'quietly', 'gentle', 'soft', 'serene', 'peace',
  'peaceful', 'slow', 'numb', 'tired', 'exhausted', 'drifting', 'sleepy',
]);

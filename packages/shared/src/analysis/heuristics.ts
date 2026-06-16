import type { Analysis, MoodVector, PageMetrics } from '../types';
import { HIGH_AROUSAL, LOW_AROUSAL, VALENCE } from './lexicon';
import { clamp, mean, sentences, variance, words } from './text';

/** Count occurrences of a character in a string. */
function count(text: string, ch: string): number {
  let n = 0;
  for (const c of text) if (c === ch) n++;
  return n;
}

/** Compute punctuation / capitalization / vocabulary / sentence metrics. */
export function computeMetrics(text: string): PageMetrics {
  const ws = words(text);
  const ss = sentences(text);
  const wordCount = ws.length;
  const sentenceCount = ss.length;

  // Punctuation
  const exclamation = count(text, '!');
  const question = count(text, '?');
  const period = count(text, '.');
  const comma = count(text, ',');
  const ellipsis = (text.match(/\.\.\.|…/g) ?? []).length;
  const dash = (text.match(/—|--/g) ?? []).length;

  // Capitalization
  const allCaps = ws.filter((w) => w.length >= 2 && w === w.toUpperCase()).length;
  const lowercaseStarts = ss.filter((s) => /^[a-z]/.test(s)).length;

  // Vocabulary
  const lower = ws.map((w) => w.toLowerCase());
  const unique = new Set(lower).size;
  const totalLen = ws.reduce((a, w) => a + w.length, 0);
  const rare = ws.filter((w) => w.length >= 8).length;

  // Sentence variety
  const lengths = ss.map((s) => words(s).length);
  const fragments = lengths.filter((l) => l > 0 && l <= 3).length;

  return {
    wordCount,
    punctuation: {
      exclamation,
      question,
      period,
      comma,
      ellipsis,
      dash,
      exclamationDensity: sentenceCount ? exclamation / sentenceCount : 0,
    },
    capitalization: {
      allCapsRatio: wordCount ? allCaps / wordCount : 0,
      lowercaseStartRatio: sentenceCount ? lowercaseStarts / sentenceCount : 0,
    },
    vocabulary: {
      typeTokenRatio: wordCount ? unique / wordCount : 0,
      avgWordLength: wordCount ? totalLen / wordCount : 0,
      rareWordRatio: wordCount ? rare / wordCount : 0,
    },
    sentenceVariety: {
      sentenceCount,
      meanLength: mean(lengths),
      lengthVariance: variance(lengths),
      fragmentRatio: sentenceCount ? fragments / sentenceCount : 0,
    },
  };
}

const LABELS: { test: (m: MoodVector) => boolean; label: string; tone: string[] }[] = [
  { test: (m) => m.valence >= 0.4 && m.arousal >= 0.6, label: 'joyful', tone: ['joyful', 'energized'] },
  { test: (m) => m.valence >= 0.4 && m.arousal < 0.6, label: 'content', tone: ['content', 'warm'] },
  { test: (m) => m.valence >= 0.1, label: 'hopeful', tone: ['hopeful', 'gentle'] },
  { test: (m) => m.valence > -0.1, label: 'neutral', tone: ['reflective'] },
  { test: (m) => m.valence > -0.4 && m.arousal < 0.5, label: 'melancholy', tone: ['melancholy', 'tender'] },
  { test: (m) => m.arousal >= 0.6, label: 'anxious', tone: ['anxious', 'restless'] },
  { test: () => true, label: 'heavy', tone: ['heavy', 'somber'] },
];

/** Derive a normalized mood vector from text + (optional) precomputed metrics. */
export function computeMood(text: string, metrics?: PageMetrics): MoodVector {
  const m = metrics ?? computeMetrics(text);
  const ws = words(text).map((w) => w.toLowerCase());

  // Valence: mean of matched lexicon scores (-5..5) normalized to [-1, 1].
  const scores = ws.map((w) => VALENCE[w]).filter((v): v is number => v !== undefined);
  const rawValence = scores.length ? mean(scores) / 5 : 0;
  const valence = clamp(rawValence, -1, 1);

  // Arousal: blend lexical arousal words with punctuation emphasis.
  const hi = ws.filter((w) => HIGH_AROUSAL.has(w)).length;
  const lo = ws.filter((w) => LOW_AROUSAL.has(w)).length;
  const lexArousal = ws.length ? (hi - lo) / Math.max(6, ws.length) : 0;
  const punctArousal =
    m.punctuation.exclamationDensity * 0.4 + m.capitalization.allCapsRatio * 2;
  const arousal = clamp(0.4 + lexArousal * 4 + punctArousal, 0, 1);

  // Intensity: how strongly we feel anything — magnitude of valence + arousal swing.
  const intensity = clamp(Math.abs(valence) * 0.7 + Math.abs(arousal - 0.4) * 0.6, 0, 1);

  const base: MoodVector = { valence, arousal, intensity, tone: [], label: '' };
  const match = LABELS.find((l) => l.test(base))!;
  return { ...base, label: match.label, tone: match.tone };
}

/** Full on-device analysis for a prose ("page") entry. */
export function analyzePage(text: string): Analysis {
  const metrics = computeMetrics(text);
  const mood = computeMood(text, metrics);
  return { engine: 'local', mood, metrics };
}

/** Baseline on-device analysis for a poem when cloud SMILE is declined. */
export function analyzePoemLocal(text: string): Analysis {
  const metrics = computeMetrics(text);
  const mood = computeMood(text, metrics);
  return { engine: 'local', mood, metrics };
}

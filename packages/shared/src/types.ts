/**
 * Core domain types shared across mobile, API, and (future) web.
 * Kept framework-free so every surface can import them.
 */

export type EntryType = 'page' | 'poem';
export type AnalysisEngine = 'local' | 'cloud';

/**
 * Normalized emotional signal that drives the wallpaper renderer.
 * - valence:   -1 (negative) .. +1 (positive)
 * - arousal:    0 (calm)      .. 1 (energetic)
 * - intensity:  0 (flat)      .. 1 (extreme) — confidence/magnitude of feeling
 */
export interface MoodVector {
  valence: number;
  arousal: number;
  intensity: number;
  /** Human-readable tone labels, e.g. ["melancholy", "tender"]. */
  tone: string[];
  /** Single dominant label for UI chips, derived from valence/arousal. */
  label: string;
}

/** Heuristic metrics computed on-device for prose ("morning pages"). */
export interface PageMetrics {
  wordCount: number;
  punctuation: {
    exclamation: number;
    question: number;
    period: number;
    comma: number;
    ellipsis: number;
    dash: number;
    /** Exclamations per sentence — a quick "emphasis" proxy. */
    exclamationDensity: number;
  };
  capitalization: {
    /** Share of ALL-CAPS words (>=2 letters). */
    allCapsRatio: number;
    /** Share of sentences that begin lowercase (stylistic choice). */
    lowercaseStartRatio: number;
  };
  vocabulary: {
    /** Unique words / total words — lexical richness. */
    typeTokenRatio: number;
    avgWordLength: number;
    /** Share of long/uncommon words (>=8 chars) — a rough "rare" proxy. */
    rareWordRatio: number;
  };
  sentenceVariety: {
    sentenceCount: number;
    meanLength: number;
    /** Variance of sentence lengths — high = varied rhythm. */
    lengthVariance: number;
    /** Share of very short (<=3 word) units — fragments. */
    fragmentRatio: number;
  };
}

/** SMILE-framework poetry analysis (produced by the cloud LLM, validated by Zod). */
export interface SmileAnalysis {
  structure: string;
  meaning: string;
  imagery: string;
  language: string;
  effect: string;
  /** Renderer hints surfaced by the model. */
  imageryTags: string[];
  paletteKeywords: string[];
  typographyKeywords: string[];
}

/** Full analysis record for an entry. */
export interface Analysis {
  engine: AnalysisEngine;
  mood: MoodVector;
  /** Present for prose entries (and as a baseline for poems). */
  metrics?: PageMetrics;
  /** Present only when a poem received cloud SMILE analysis. */
  smile?: SmileAnalysis;
}

/** Design tokens consumed by the Skia renderer (and a future web canvas). */
export interface DesignTokens {
  /** Background gradient stops as hex strings. */
  background: [string, string];
  /** Primary text color. */
  textColor: string;
  /** Accent color for emphasis glyphs. */
  accentColor: string;
  fontFamily: string;
  fontWeight: 'light' | 'regular' | 'medium' | 'bold';
  textTransform: 'none' | 'uppercase' | 'lowercase';
  /** Base font size multiplier relative to template default. */
  scale: number;
  /** Vertical rhythm: line-height multiplier. */
  lineHeight: number;
  /** Layout template id; presets share tokens but differ in composition. */
  preset: string;
}

import { describe, expect, it } from 'vitest';
import { analyzePage, computeMetrics, computeMood } from './heuristics';

describe('computeMetrics', () => {
  it('counts words, sentences, and punctuation', () => {
    const m = computeMetrics('I am happy! Are you? Yes.');
    expect(m.wordCount).toBe(6);
    expect(m.sentenceVariety.sentenceCount).toBe(3);
    expect(m.punctuation.exclamation).toBe(1);
    expect(m.punctuation.question).toBe(1);
  });

  it('detects all-caps ratio and lowercase sentence starts', () => {
    const m = computeMetrics('STOP now.\nthen go.');
    expect(m.capitalization.allCapsRatio).toBeGreaterThan(0);
    expect(m.capitalization.lowercaseStartRatio).toBeGreaterThan(0);
  });

  it('measures lexical richness via type-token ratio', () => {
    const repetitive = computeMetrics('the the the the');
    const varied = computeMetrics('quiet rivers carry distant light');
    expect(varied.vocabulary.typeTokenRatio).toBeGreaterThan(
      repetitive.vocabulary.typeTokenRatio,
    );
  });
});

describe('computeMood', () => {
  it('reads positive valence from happy text', () => {
    const mood = computeMood('I feel grateful, hopeful and full of joy and love.');
    expect(mood.valence).toBeGreaterThan(0.2);
  });

  it('reads negative valence from sad text', () => {
    const mood = computeMood('I am lonely, broken and full of grief and despair.');
    expect(mood.valence).toBeLessThan(-0.2);
  });

  it('raises arousal with exclamation and caps', () => {
    const calm = computeMood('a slow quiet evening, still and gentle.');
    const loud = computeMood('SO EXCITED!!! this is AMAZING and thrilling!!!');
    expect(loud.arousal).toBeGreaterThan(calm.arousal);
  });

  it('is deterministic', () => {
    const a = computeMood('the rain falls soft and grey');
    const b = computeMood('the rain falls soft and grey');
    expect(a).toEqual(b);
  });
});

describe('analyzePage', () => {
  it('returns a local engine analysis with mood + metrics', () => {
    const res = analyzePage('Today was good. I smiled.');
    expect(res.engine).toBe('local');
    expect(res.mood.label).toBeTruthy();
    expect(res.metrics?.wordCount).toBeGreaterThan(0);
  });
});

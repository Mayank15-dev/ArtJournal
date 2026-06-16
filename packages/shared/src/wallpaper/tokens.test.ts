import { describe, expect, it } from 'vitest';
import type { MoodVector } from '../types';
import { hslToHex, moodToTokens } from './tokens';

const mood = (over: Partial<MoodVector>): MoodVector => ({
  valence: 0,
  arousal: 0.4,
  intensity: 0.4,
  tone: [],
  label: 'neutral',
  ...over,
});

describe('hslToHex', () => {
  it('produces 6-digit hex', () => {
    expect(hslToHex(40, 0.5, 0.3)).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('moodToTokens', () => {
  it('maps positive valence to warmer hue than negative', () => {
    const warm = moodToTokens(mood({ valence: 0.9 }));
    const cool = moodToTokens(mood({ valence: -0.9 }));
    expect(warm.background[0]).not.toEqual(cool.background[0]);
  });

  it('uses uppercase for loud high-intensity moods', () => {
    const loud = moodToTokens(mood({ arousal: 0.9, intensity: 0.8 }));
    expect(loud.textTransform).toBe('uppercase');
  });

  it('uses lowercase for calm moods', () => {
    const calm = moodToTokens(mood({ arousal: 0.2 }));
    expect(calm.textTransform).toBe('lowercase');
  });

  it('is deterministic for the same mood', () => {
    const a = moodToTokens(mood({ valence: 0.3, arousal: 0.5 }));
    const b = moodToTokens(mood({ valence: 0.3, arousal: 0.5 }));
    expect(a).toEqual(b);
  });

  it('respects the chosen preset font', () => {
    expect(moodToTokens(mood({}), 'mono-stark').fontFamily).toBe('JetBrainsMono');
  });
});

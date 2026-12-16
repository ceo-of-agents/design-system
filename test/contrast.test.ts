import { describe, expect, it } from 'vitest';
import { contrastRatio, measure, requiredPairs } from '../src';
import type { Theme } from '../src';

describe('contrast maths', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
    expect(contrastRatio('#FFF', '#fff')).toBe(1);
  });
});

describe.each<Theme>(['light', 'dark'])('required contrast pairs, %s theme', (theme) => {
  it('covers text, control borders, focus ring and the filled button', () => {
    expect(requiredPairs.length).toBe(12 + 3 + 5 + 1);
  });

  it.each(requiredPairs.map((p) => [`${p.foreground} on ${p.background} (min ${p.min})`, p] as const))('%s', (_label, p) => {
    expect(measure(p, theme)).toBeGreaterThanOrEqual(p.min);
  });
});

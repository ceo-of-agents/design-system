import { describe, expect, it } from 'vitest';
import { contrastRatio, disabledPairs, lookNames, measure, requiredPairs, streamColorNames } from '../src';

describe('contrast maths', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
    expect(contrastRatio('#FFF', '#fff')).toBe(1);
  });
});

describe('required contrast pairs', () => {
  it('covers text, control borders, focus ring, buttons, status, avatars and looks', () => {
    const names = new Set(requiredPairs.map((p) => `${p.foreground}|${p.background}`));
    for (const key of [
      'text.on-primary|action.primary.bg',
      'border.control|bg.soft',
      'focus.ring|bg.overlay',
      'status.danger.fg|status.danger.bg',
      'status.success.icon|status.success.bg',
      'avatar.person.fg|avatar.person.bg',
      'avatar.cos.fg|avatar.cos.bg',
    ]) {
      expect(names.has(key), key).toBe(true);
    }
    expect(requiredPairs.length).toBeGreaterThanOrEqual(80);
  });

  it.each(requiredPairs.map((p) => [`${p.foreground} on ${p.background} (min ${p.min})`, p] as const))('%s', (_label, p) => {
    expect(measure(p)).toBeGreaterThanOrEqual(p.min);
  });

  it.each(lookNames.map((n) => [n] as const))('look %s: glyph on tile', (name) => {
    const pair = requiredPairs.find((p) => p.foreground === `look.${name}.glyph` && p.background === `look.${name}.bg`);
    expect(pair, name).toBeDefined();
    expect(measure(pair!)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(streamColorNames.map((n) => [n] as const))('stream %s: text on the fill in every state', (name) => {
    const pairs = requiredPairs.filter((p) => p.foreground === `stream.${name}.fg`);
    expect(pairs.map((p) => p.background)).toEqual([`stream.${name}.bg`, `stream.${name}.bg.hover`, `stream.${name}.bg.pressed`]);
    for (const p of pairs) expect(measure(p)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(disabledPairs.map((p) => [`${p.foreground} on ${p.background}`, p] as const))('disabled %s aims for 3:1', (_label, p) => {
    expect(measure(p)).toBeGreaterThanOrEqual(3);
  });
});

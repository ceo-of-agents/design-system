import { act, render, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { durationMs, livePhaseStyle, livePhaseValue, staggerIndex, staggerStyle, useLivePhase, usePrefersReducedMotion } from './motion';
import { readSrc, rule } from '../../../test/css-helpers';

type Listener = (event: { matches: boolean }) => void;

/** A matchMedia stand-in whose `matches` can be flipped, with change listeners. */
function mockMatchMedia(initial: boolean) {
  const listeners = new Set<Listener>();
  const query = {
    matches: initial,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: (_: string, fn: Listener) => listeners.add(fn),
    removeEventListener: (_: string, fn: Listener) => listeners.delete(fn),
  };
  vi.stubGlobal('matchMedia', vi.fn(() => query));
  return {
    set(matches: boolean) {
      query.matches = matches;
      listeners.forEach((fn) => fn({ matches }));
    },
    listeners,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute('data-ds-hidden');
});

describe('usePrefersReducedMotion', () => {
  it('reads the system setting and follows a change', () => {
    const media = mockMatchMedia(false);
    const { result, unmount } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(false);
    act(() => media.set(true));
    expect(result.current).toBe(true);
    unmount();
    expect(media.listeners.size).toBe(0);
  });

  it('is true at once when the setting is already on', () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(true);
  });

  it('is false where matchMedia does not exist (server, jsdom)', () => {
    vi.stubGlobal('matchMedia', undefined);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(false);
  });
});

describe('the shared live phase', () => {
  it('is a negative delay inside one loop, so every loop shares one phase', () => {
    const loop = durationMs('loop');
    expect(loop).toBe(1600);
    for (const now of [0, 1, 1599, 1600, 12345.6]) {
      vi.spyOn(performance, 'now').mockReturnValue(now);
      const value = livePhaseValue();
      expect(value).toMatch(/^-?\d+ms$/);
      const ms = parseInt(value, 10);
      expect(ms).toBeLessThanOrEqual(0);
      expect(ms).toBeGreaterThan(-loop);
      expect(ms).toBe(-Math.round(now % loop) || 0);
    }
    vi.restoreAllMocks();
  });

  it('livePhaseStyle returns the custom property for inline use', () => {
    expect(Object.keys(livePhaseStyle())).toEqual(['--ds-live-phase']);
  });

  it('useLivePhase writes --ds-live-phase on the element when it mounts', () => {
    function Live() {
      const ref = useLivePhase<HTMLSpanElement>();
      return <span ref={ref} data-testid="live" />;
    }
    const { getByTestId } = render(<Live />);
    expect(getByTestId('live').style.getPropertyValue('--ds-live-phase')).toMatch(/^-?\d+ms$/);
  });

  it('marks the root while the window is hidden, with one listener only', () => {
    const add = vi.spyOn(document, 'addEventListener');
    function Live() {
      const ref = useLivePhase<HTMLSpanElement>();
      return <span ref={ref} />;
    }
    render(<><Live /><Live /></>);
    render(<Live />);
    expect(add.mock.calls.filter(([type]) => type === 'visibilitychange').length).toBeLessThanOrEqual(1);
    const hidden = vi.spyOn(document, 'hidden', 'get');
    hidden.mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(document.documentElement).toHaveAttribute('data-ds-hidden');
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(document.documentElement).not.toHaveAttribute('data-ds-hidden');
    add.mockRestore();
    hidden.mockRestore();
  });
});

describe('stagger', () => {
  it('counts up to the stagger maximum and the rest take the last slot (they enter together)', () => {
    expect([0, 1, 5, 6, 7, 40].map(staggerIndex)).toEqual([0, 1, 5, 6, 6, 6]);
    expect(staggerIndex(-3)).toBe(0);
  });

  it('staggerStyle hands the slot to CSS', () => {
    expect(staggerStyle(2)).toEqual({ '--ds-stagger-index': 2 });
    expect(staggerStyle(99)).toEqual({ '--ds-stagger-index': 6 });
  });
});

describe('shared motion layer (base.css contract)', () => {
  const css = readSrc('base.css');
  const reduced = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'));

  it('uses tokens only: no raw durations, curves or scales', () => {
    expect(css.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/cubic-bezier|\d\s*ms\b|\d\s*s\b/);
    expect(rule(css, '.ds-pop')).toContain('var(--motion-duration-base) var(--motion-easing-pop)');
    expect(rule(css, '.ds-draw')).toContain('var(--motion-duration-fold) var(--motion-easing-draw)');
    expect(rule(css, '.ds-fade-in')).toContain('var(--motion-duration-base) var(--motion-easing-appear)');
  });

  it('every live loop runs on the loop duration, the move curve and the shared phase', () => {
    for (const selector of ['.ds-live-halo::after', '.ds-shimmer-text', '.ds-skeleton-shimmer']) {
      const body = rule(css, selector);
      expect(body, selector).toContain('var(--motion-duration-loop) var(--motion-easing-move) infinite');
      expect(body, selector).toContain('var(--ds-live-phase');
    }
  });

  it('the halo grows to the halo scale and fades from the halo opacity; the shimmer never drops below text.secondary', () => {
    expect(css).toMatch(/@keyframes ds-live-halo \{[^@]*scale\(var\(--motion-scale-halo\)\)/);
    expect(css).toMatch(/@keyframes ds-live-halo \{\s*from \{[^}]*var\(--opacity-halo\)/);
    const shimmer = rule(css, '.ds-shimmer-text');
    expect(shimmer).toContain('var(--color-text-secondary)');
    expect(shimmer).toContain('var(--color-text-primary)');
    expect(shimmer).not.toMatch(/text-muted|text-disabled/);
  });

  it('a pressable control scales to the press scale (not while disabled) and returns in fast', () => {
    expect(css).toContain('scale: var(--motion-scale-press)');
    expect(css).toContain(':not(:disabled)');
    expect(rule(css, '.ds-pressable')).toContain('var(--motion-duration-fast)');
  });

  it('loops pause while the window is hidden', () => {
    expect(css).toMatch(/:root\[data-ds-hidden\] \.ds-live-halo::after,[\s\S]*animation-play-state: paused/);
  });

  it('reduced motion: one-frame durations, loops stop, nothing scales, slides or staggers', () => {
    expect(reduced).toContain('animation-duration: var(--motion-duration-frame)');
    expect(reduced).toMatch(/\.ds-live-halo::after,\s*\.ds-skeleton-shimmer \{ animation: none; \}/);
    expect(reduced).toMatch(/\.ds-live-halo::after \{ display: none; \}/);
    expect(reduced).toMatch(/\.ds-shimmer-text \{[^}]*animation: none;[^}]*background-image: none;/);
    expect(reduced).toContain('--ds-stagger-index: 0');
    expect(reduced).toContain('animation-name: ds-fade-in');
    expect(reduced).toMatch(/\.ds-pressable\.is-pressed \{ scale: none; \}/);
  });
});

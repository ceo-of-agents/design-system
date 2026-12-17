import { computePosition } from './position';

const viewport = { width: 1000, height: 800 };
const size = { width: 200, height: 160 };
const base = { size, viewport, gap: 8, margin: 8 };

describe('computePosition', () => {
  it('opens below the trigger, 8 px away, aligned to its start edge', () => {
    const result = computePosition({ ...base, anchor: { top: 100, bottom: 136, left: 40, right: 120 }, align: 'start' });
    expect(result).toEqual({ top: 144, left: 40, side: 'bottom', align: 'start' });
  });

  it('aligns to the end edge when asked', () => {
    const result = computePosition({ ...base, anchor: { top: 100, bottom: 136, left: 400, right: 480 }, align: 'end' });
    expect(result.left).toBe(280);
    expect(result.align).toBe('end');
  });

  it('flips above when there is no room below', () => {
    const result = computePosition({ ...base, anchor: { top: 700, bottom: 736, left: 40, right: 120 }, align: 'start' });
    expect(result.side).toBe('top');
    expect(result.top).toBe(700 - 8 - 160);
  });

  it('flips to the other edge when it would leave the window', () => {
    const result = computePosition({ ...base, anchor: { top: 100, bottom: 136, left: 900, right: 980 }, align: 'start' });
    expect(result.align).toBe('end');
    expect(result.left).toBe(780);
  });

  it('stays 8 px inside the window when neither side fits', () => {
    const result = computePosition({ ...base, size: { width: 1100, height: 160 }, anchor: { top: 100, bottom: 136, left: 500, right: 580 }, align: 'start' });
    expect(result.left).toBe(8);
    const tall = computePosition({ ...base, size: { width: 200, height: 780 }, anchor: { top: 400, bottom: 436, left: 40, right: 120 }, align: 'start' });
    expect(tall.top).toBeGreaterThanOrEqual(8);
    expect(tall.top + 780).toBeLessThanOrEqual(792);
  });

  it('places a context menu at a zero-size anchor', () => {
    const result = computePosition({ ...base, anchor: { top: 50, bottom: 50, left: 60, right: 60 }, align: 'start' });
    expect(result).toMatchObject({ top: 58, left: 60, side: 'bottom' });
  });
});

import { computePosition, computeTooltipPosition, computeSubmenuPosition } from './position';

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

describe('computeTooltipPosition', () => {
  const tip = { size: { width: 200, height: 30 }, viewport, gap: 8, margin: 8 };
  const middle = { top: 400, bottom: 436, left: 400, right: 500 };

  it('centres on the preferred side', () => {
    expect(computeTooltipPosition({ ...tip, anchor: middle, placement: 'top' })).toEqual({ top: 362, left: 350, side: 'top' });
    expect(computeTooltipPosition({ ...tip, anchor: middle, placement: 'bottom' })).toEqual({ top: 444, left: 350, side: 'bottom' });
    expect(computeTooltipPosition({ ...tip, anchor: middle, placement: 'left' })).toEqual({ top: 403, left: 192, side: 'left' });
    expect(computeTooltipPosition({ ...tip, anchor: middle, placement: 'right' })).toEqual({ top: 403, left: 508, side: 'right' });
  });

  it('flips to the opposite side when there is no room', () => {
    expect(computeTooltipPosition({ ...tip, anchor: { top: 10, bottom: 46, left: 400, right: 500 }, placement: 'top' }).side).toBe('bottom');
    expect(computeTooltipPosition({ ...tip, anchor: { top: 760, bottom: 796, left: 400, right: 500 }, placement: 'bottom' }).side).toBe('top');
    expect(computeTooltipPosition({ ...tip, anchor: { top: 400, bottom: 436, left: 20, right: 60 }, placement: 'left' }).side).toBe('right');
    expect(computeTooltipPosition({ ...tip, anchor: { top: 400, bottom: 436, left: 940, right: 980 }, placement: 'right' }).side).toBe('left');
  });

  it('turns to another axis when neither side of the first one fits', () => {
    const narrow = { ...tip, viewport: { width: 260, height: 800 } };
    expect(computeTooltipPosition({ ...narrow, anchor: { top: 400, bottom: 436, left: 100, right: 160 }, placement: 'right' }).side).toBe('top');
  });

  it('stays inside the window next to an edge', () => {
    expect(computeTooltipPosition({ ...tip, anchor: { top: 400, bottom: 436, left: 0, right: 40 }, placement: 'top' }).left).toBe(8);
    expect(computeTooltipPosition({ ...tip, anchor: { top: 400, bottom: 436, left: 970, right: 1000 }, placement: 'top' }).left).toBe(792);
  });
});

describe('computePosition preferring the top', () => {
  const base = { size: { width: 300, height: 200 }, viewport: { width: 960, height: 600 }, align: 'end' as const, gap: 8, margin: 8, prefer: 'top' as const };

  it('opens above, end aligned, and below only when there is no room above', () => {
    expect(computePosition({ ...base, anchor: { top: 540, bottom: 564, left: 700, right: 800 } })).toMatchObject({ top: 332, left: 500, side: 'top' });
    expect(computePosition({ ...base, anchor: { top: 40, bottom: 64, left: 700, right: 800 } })).toMatchObject({ top: 72, side: 'bottom' });
  });
});

describe('computeSubmenuPosition', () => {
  const base = { viewport: { width: 960, height: 600 }, gap: 4, margin: 8 };
  const size = { width: 200, height: 200 };

  it('takes the end side when it fits, top aligned with its row', () => {
    const result = computeSubmenuPosition({ ...base, size, menu: { top: 100, bottom: 400, left: 100, right: 400 }, row: { top: 300, bottom: 328, left: 108, right: 392 } });
    expect(result).toEqual({ top: 300, left: 404, side: 'right' });
  });

  it('takes the start side at the end edge and stays inside the bottom edge', () => {
    const result = computeSubmenuPosition({ ...base, size, menu: { top: 200, bottom: 560, left: 640, right: 940 }, row: { top: 500, bottom: 528, left: 648, right: 932 } });
    expect(result).toEqual({ top: 392, left: 436, side: 'left' });
  });

  it('takes the roomier side and stays inside the window when neither fits', () => {
    const result = computeSubmenuPosition({ ...base, size: { width: 300, height: 700 }, menu: { top: 8, bottom: 500, left: 200, right: 500 }, row: { top: 40, bottom: 68, left: 208, right: 492 } });
    expect(result.side).toBe('right');
    expect(result.left).toBe(504);
    expect(result.top).toBe(8);
  });
});

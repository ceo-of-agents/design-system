import { clampCrop, cropKey, cropRect, displayBox, initialCrop, panBy, visibleSide, zoomTo } from './crop-math';

describe('crop math', () => {
  it('starts centred at zoom 1 and shows the short side', () => {
    expect(initialCrop()).toEqual({ zoom: 1, x: 0.5, y: 0.5 });
    expect(visibleSide(400, 200, 1)).toBe(200);
    expect(visibleSide(400, 200, 2)).toBe(100);
    expect(cropRect(400, 200, initialCrop())).toEqual({ sx: 100, sy: 0, side: 200 });
  });

  it('keeps the window inside the picture', () => {
    // 400 x 200 at zoom 1: the window is 200 wide, so its centre runs from 0.25 to 0.75 across and is fixed down.
    expect(clampCrop(400, 200, { zoom: 1, x: 0, y: 0 })).toEqual({ zoom: 1, x: 0.25, y: 0.5 });
    expect(clampCrop(400, 200, { zoom: 1, x: 1, y: 1 })).toEqual({ zoom: 1, x: 0.75, y: 0.5 });
    const corner = clampCrop(200, 200, { zoom: 9, x: 0, y: 1 }, 3);
    expect(corner.zoom).toBe(3);
    expect(corner.x).toBeCloseTo(1 / 6);
    expect(corner.y).toBeCloseTo(5 / 6);
    expect(clampCrop(200, 200, { zoom: 0.2, x: 0.5, y: 0.5 }).zoom).toBe(1);
  });

  it('pans with the pointer: the picture follows it, and stays clamped', () => {
    const start = { zoom: 2, x: 0.5, y: 0.5 };
    // A frame is 100 px; a 10 px drag right is 0.1 frame; the window (half the picture) moves left by 0.05.
    const moved = panBy(200, 200, start, 0.1, 0, 3);
    expect(moved.x).toBeCloseTo(0.45);
    expect(moved.y).toBe(0.5);
    expect(panBy(200, 200, start, 50, 50, 3)).toEqual({ zoom: 2, x: 0.25, y: 0.25 });
    expect(panBy(200, 200, start, -50, -50, 3)).toEqual({ zoom: 2, x: 0.75, y: 0.75 });
  });

  it('zooms and re-clamps the centre', () => {
    const corner = { zoom: 2, x: 0.25, y: 0.25 };
    expect(zoomTo(200, 200, corner, 1, 3)).toEqual({ zoom: 1, x: 0.5, y: 0.5 });
    expect(zoomTo(200, 200, corner, 5, 3).zoom).toBe(3);
  });

  it('always covers the frame: the box is at least the frame and holds the window', () => {
    for (const crop of [initialCrop(), { zoom: 2.5, x: 0, y: 1 }, { zoom: 3, x: 0.3, y: 0.9 }]) {
      const box = displayBox(400, 200, crop, 3);
      expect(box.width).toBeGreaterThanOrEqual(100);
      expect(box.height).toBeGreaterThanOrEqual(100);
      expect(box.left).toBeLessThanOrEqual(0.000001);
      expect(box.top).toBeLessThanOrEqual(0.000001);
      expect(box.left + box.width).toBeGreaterThanOrEqual(100 - 0.000001);
      expect(box.top + box.height).toBeGreaterThanOrEqual(100 - 0.000001);
    }
  });

  it('moves and zooms with keys', () => {
    const c = { zoom: 2, x: 0.5, y: 0.5 };
    expect(cropKey(200, 200, c, 'ArrowRight', false, 3)!.x).toBeLessThan(0.5);
    expect(cropKey(200, 200, c, 'ArrowDown', false, 3)!.y).toBeLessThan(0.5);
    const small = cropKey(200, 200, c, 'ArrowLeft', false, 3)!.x - 0.5;
    const big = cropKey(200, 200, c, 'ArrowLeft', true, 3)!.x - 0.5;
    expect(big).toBeCloseTo(small * 4);
    expect(cropKey(200, 200, c, '+', false, 3)!.zoom).toBeCloseTo(2.1);
    expect(cropKey(200, 200, c, '-', false, 3)!.zoom).toBeCloseTo(1.9);
    expect(cropKey(200, 200, { zoom: 1, x: 0.5, y: 0.5 }, '-', false, 3)!.zoom).toBe(1);
    expect(cropKey(200, 200, c, 'q', false, 3)).toBeNull();
  });
});

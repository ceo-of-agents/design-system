import { pictureShape, pictureSize } from './picture-size';

const free = { freeWidth: 800, freeHeight: 500 };

describe('pictureSize', () => {
  it('fits a picture whole and doubles it in one step', () => {
    expect(pictureSize({ width: 1600, height: 1200, ...free, scalable: false })).toEqual({ fitted: 500 / 1200, zoomed: 1000 / 1200, canZoom: true });
  });

  it('never draws a bitmap over its own size, so a small one has no zoom', () => {
    expect(pictureSize({ width: 32, height: 32, ...free, scalable: false })).toEqual({ fitted: 1, zoomed: 1, canZoom: false });
    // Doubling would pass the natural size: the zoom stops there.
    expect(pictureSize({ width: 1000, height: 800, ...free, scalable: false })).toMatchObject({ zoomed: 1, canZoom: true });
  });

  it('grows a vector picture to fill the space, and doubles it', () => {
    expect(pictureSize({ width: 32, height: 32, ...free, scalable: true })).toEqual({ fitted: 500 / 32, zoomed: 1000 / 32, canZoom: true });
  });

  it('fills the short side for very wide and very tall pictures, at most three times', () => {
    // 10 to 1: fitted by width (0.4), filling the height would be 2.5 = 6.25 times, so it stops at 3 times.
    expect(pictureSize({ width: 2000, height: 200, ...free, scalable: true }).zoomed).toBeCloseTo(1.2);
    // 1 to 5: fitted by height (0.25), filling the width would be 4 = 16 times.
    expect(pictureSize({ width: 200, height: 2000, ...free, scalable: true }).zoomed).toBeCloseTo(0.75);
    // 4 to 1 in a near-square space: filling the height is under the limit.
    expect(pictureSize({ width: 800, height: 200, freeWidth: 800, freeHeight: 500, scalable: true }).zoomed).toBe(2.5);
  });

  it('turns the zoom off when it would add 1 px or less', () => {
    expect(pictureSize({ width: 800.5, height: 400, ...free, scalable: false }).canZoom).toBe(false);
    expect(pictureSize({ width: 802, height: 400, ...free, scalable: false }).canZoom).toBe(true);
  });

  it('names the shape: over 3 to 1 is wide, under 1 to 2 is tall', () => {
    expect(pictureShape(300, 100)).toBe('regular');
    expect(pictureShape(301, 100)).toBe('wide');
    expect(pictureShape(100, 200)).toBe('regular');
    expect(pictureShape(100, 201)).toBe('tall');
  });
});

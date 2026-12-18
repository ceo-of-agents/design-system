import { hexToHsl, hslToHex, normaliseHex, thumbPosition, wheelKey, wheelPoint } from './colour-math';

describe('colour math', () => {
  it('normalises hex codes', () => {
    expect(normaliseHex('#60a5fa')).toBe('#60A5FA');
    expect(normaliseHex('abc')).toBe('#AABBCC');
    expect(normaliseHex(' #FFF ')).toBe('#FFFFFF');
    expect(normaliseHex('#12345')).toBeNull();
    expect(normaliseHex('red')).toBeNull();
  });

  it('converts HSL to hex and back', () => {
    expect(hslToHex({ hue: 0, saturation: 100, lightness: 50 })).toBe('#FF0000');
    expect(hslToHex({ hue: 120, saturation: 100, lightness: 50 })).toBe('#00FF00');
    expect(hslToHex({ hue: 240, saturation: 0, lightness: 100 })).toBe('#FFFFFF');
    expect(hslToHex({ hue: 380, saturation: 100, lightness: 50 })).toBe(hslToHex({ hue: 20, saturation: 100, lightness: 50 }));
    const back = hexToHsl('#60A5FA');
    expect(hslToHex(back)).toBe('#60A5FA');
    expect(Math.round(back.hue)).toBe(213);
    expect(hexToHsl('nope')).toEqual({ hue: 0, saturation: 0, lightness: 0 });
  });

  it('maps a point on the wheel to hue and saturation, hue 0 at the top and clockwise', () => {
    expect(wheelPoint(0, -50, 50)).toEqual({ hue: 0, saturation: 100 });
    expect(wheelPoint(25, 0, 50)).toEqual({ hue: 90, saturation: 50 });
    expect(wheelPoint(0, 50, 50).hue).toBe(180);
    expect(wheelPoint(-50, 0, 50).hue).toBe(270);
    expect(wheelPoint(500, 0, 50).saturation).toBe(100);
  });

  it('places the thumb where wheelPoint reads it', () => {
    expect(thumbPosition(0, 100)).toEqual({ left: 50, top: 0 });
    const { left, top } = thumbPosition(90, 50);
    expect(left).toBeCloseTo(75);
    expect(top).toBeCloseTo(50);
  });

  it('moves the colour with keys', () => {
    const start = { hue: 358, saturation: 50, lightness: 40 };
    expect(wheelKey(start, 'ArrowRight', false)?.hue).toBe(3);
    expect(wheelKey(start, 'ArrowUp', false)?.hue).toBe(3);
    expect(wheelKey(start, 'ArrowLeft', false)?.hue).toBe(353);
    expect(wheelKey(start, 'ArrowRight', true)).toEqual({ ...start, saturation: 55 });
    expect(wheelKey({ ...start, saturation: 98 }, 'ArrowUp', true)?.saturation).toBe(100);
    expect(wheelKey(start, 'PageUp', false)?.lightness).toBe(45);
    expect(wheelKey({ ...start, lightness: 2 }, 'PageDown', false)?.lightness).toBe(0);
    expect(wheelKey(start, 'Home', false)?.hue).toBe(0);
    expect(wheelKey(start, 'End', false)?.hue).toBe(359);
    expect(wheelKey(start, 'a', false)).toBeNull();
  });
});

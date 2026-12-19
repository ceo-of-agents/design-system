// Pure colour helpers for the custom colour wheel: HSL <-> hex, wheel geometry and key steps.

/** Hue 0 to 360, saturation and lightness 0 to 100. */
export interface Hsl {
  hue: number;
  saturation: number;
  lightness: number;
}

/** One arrow key press changes the hue (or the saturation with Shift) by this much. */
export const HUE_STEP = 5;
export const SATURATION_STEP = 5;
/** Page Up and Page Down change the lightness by this much. */
export const LIGHTNESS_STEP = 5;

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/** Hue wrapped into 0 up to (not including) 360. */
export const wrapHue = (hue: number): number => ((hue % 360) + 360) % 360;

/** `#RRGGBB` in upper case from `#RGB` or `#RRGGBB` (the `#` is optional), else `null`. */
export function normaliseHex(text: string): string | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim());
  if (!match) return null;
  const raw = match[1] ?? '';
  const digits = raw.length === 3 ? [...raw].map((c) => c + c).join('') : raw;
  return `#${digits.toUpperCase()}`;
}

/** `#RRGGBB` in upper case. */
export function hslToHex({ hue, saturation, lightness }: Hsl): string {
  const h = wrapHue(hue);
  const s = clamp(saturation, 0, 100) / 100;
  const l = clamp(lightness, 0, 100) / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const part = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return `#${part(f(0))}${part(f(8))}${part(f(4))}`.toUpperCase();
}

/** The HSL of a `#RGB` or `#RRGGBB` colour; black for anything else. */
export function hexToHsl(hex: string): Hsl {
  const n = parseInt((normaliseHex(hex) ?? '#000000').slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const lightness = (max + min) / 2;
  if (d === 0) return { hue: 0, saturation: 0, lightness: lightness * 100 };
  const saturation = d / (1 - Math.abs(2 * lightness - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { hue: wrapHue(h * 60), saturation: saturation * 100, lightness: lightness * 100 };
}

/** Hue and saturation of a point on the wheel: `dx` and `dy` from the centre (y down), `radius` of the wheel. Hue 0 is at the top, clockwise. */
export function wheelPoint(dx: number, dy: number, radius: number): { hue: number; saturation: number } {
  const hue = wrapHue((Math.atan2(dx, -dy) * 180) / Math.PI);
  const saturation = clamp((Math.hypot(dx, dy) / Math.max(1, radius)) * 100, 0, 100);
  return { hue, saturation };
}

/** Where the thumb sits for a hue and saturation, as a percentage of the wheel's width and height from its top left corner. */
export function thumbPosition(hue: number, saturation: number): { left: number; top: number } {
  const angle = (hue * Math.PI) / 180;
  const radius = clamp(saturation, 0, 100) / 2;
  return { left: 50 + Math.sin(angle) * radius, top: 50 - Math.cos(angle) * radius };
}

/**
 * The colour after a key on the wheel, or `null` when the key is not a move. Left and Down lower the hue, Right and Up raise it
 * (it wraps); with Shift the same keys change the saturation. Page Up and Page Down change the lightness, Home and End set the hue to 0 and 359.
 */
export function wheelKey(hsl: Hsl, key: string, shift: boolean): Hsl | null {
  const sign = key === 'ArrowRight' || key === 'ArrowUp' ? 1 : key === 'ArrowLeft' || key === 'ArrowDown' ? -1 : 0;
  if (sign !== 0) {
    return shift
      ? { ...hsl, saturation: clamp(hsl.saturation + sign * SATURATION_STEP, 0, 100) }
      : { ...hsl, hue: wrapHue(hsl.hue + sign * HUE_STEP) };
  }
  if (key === 'PageUp') return { ...hsl, lightness: clamp(hsl.lightness + LIGHTNESS_STEP, 0, 100) };
  if (key === 'PageDown') return { ...hsl, lightness: clamp(hsl.lightness - LIGHTNESS_STEP, 0, 100) };
  if (key === 'Home') return { ...hsl, hue: 0 };
  if (key === 'End') return { ...hsl, hue: 359 };
  return null;
}

// Pure crop helpers for the Picture tab. The crop is a square window over the picture: `zoom` 1 shows the largest centred
// square (the short side), more zoom shows a smaller one. `x` and `y` are the centre of that window as a fraction of the
// picture's width and height (0 to 1), so the value does not depend on the picture's pixel size.

export interface CropValue {
  /** 1 or more. */
  zoom: number;
  /** The window's centre across the picture, 0 (left edge) to 1 (right edge). */
  x: number;
  /** The window's centre down the picture, 0 (top edge) to 1 (bottom edge). */
  y: number;
}

/** The window in source pixels: top left corner and side. */
export interface CropRect {
  sx: number;
  sy: number;
  side: number;
}

export const MIN_ZOOM = 1;
export const DEFAULT_MAX_ZOOM = 3;
/** An arrow key moves the picture this far in frame fractions of 1/ KEY_STEP_DIVISOR of the frame; Shift moves four times as far. */
export const KEY_STEP_DIVISOR = 30;
/** Plus and minus change the zoom by this much. */
export const ZOOM_STEP = 0.1;

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/** Centred, zoom 1. */
export const initialCrop = (): CropValue => ({ zoom: MIN_ZOOM, x: 0.5, y: 0.5 });

/** The side of the window in source pixels. */
export const visibleSide = (width: number, height: number, zoom: number): number => Math.min(width, height) / Math.max(MIN_ZOOM, zoom);

/** Keeps the zoom in range and the window inside the picture, so the picture always covers the frame. */
export function clampCrop(width: number, height: number, crop: CropValue, maxZoom = DEFAULT_MAX_ZOOM): CropValue {
  const zoom = clamp(crop.zoom, MIN_ZOOM, Math.max(MIN_ZOOM, maxZoom));
  const side = visibleSide(width, height, zoom);
  const halfX = side / 2 / width;
  const halfY = side / 2 / height;
  return { zoom, x: clamp(crop.x, halfX, 1 - halfX), y: clamp(crop.y, halfY, 1 - halfY) };
}

/** The window in source pixels, for the export. */
export function cropRect(width: number, height: number, crop: CropValue, maxZoom = DEFAULT_MAX_ZOOM): CropRect {
  const k = clampCrop(width, height, crop, maxZoom);
  const side = visibleSide(width, height, k.zoom);
  return { sx: k.x * width - side / 2, sy: k.y * height - side / 2, side };
}

/** Moves the picture by `dx` and `dy` frame fractions (1 is the whole frame width); the picture follows the pointer. */
export function panBy(width: number, height: number, crop: CropValue, dx: number, dy: number, maxZoom = DEFAULT_MAX_ZOOM): CropValue {
  const side = visibleSide(width, height, crop.zoom);
  return clampCrop(width, height, { ...crop, x: crop.x - (dx * side) / width, y: crop.y - (dy * side) / height }, maxZoom);
}

/** Sets the zoom and keeps the window inside the picture. */
export const zoomTo = (width: number, height: number, crop: CropValue, zoom: number, maxZoom = DEFAULT_MAX_ZOOM): CropValue =>
  clampCrop(width, height, { ...crop, zoom }, maxZoom);

/** Where to draw the whole picture inside the frame, as percentages of the frame's size, so the window fills the frame. */
export function displayBox(width: number, height: number, crop: CropValue, maxZoom = DEFAULT_MAX_ZOOM): { left: number; top: number; width: number; height: number } {
  const { sx, sy, side } = cropRect(width, height, crop, maxZoom);
  return { left: (-sx / side) * 100, top: (-sy / side) * 100, width: (width / side) * 100, height: (height / side) * 100 };
}

/** The crop after a key on the frame, or `null` when the key is not a move. Arrows move the picture, plus and minus zoom. */
export function cropKey(width: number, height: number, crop: CropValue, key: string, shift: boolean, maxZoom = DEFAULT_MAX_ZOOM): CropValue | null {
  const step = (shift ? 4 : 1) / KEY_STEP_DIVISOR;
  const move: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  const delta = move[key];
  if (delta) return panBy(width, height, crop, delta[0], delta[1], maxZoom);
  if (key === '+' || key === '=') return zoomTo(width, height, crop, crop.zoom + ZOOM_STEP, maxZoom);
  if (key === '-' || key === '_') return zoomTo(width, height, crop, crop.zoom - ZOOM_STEP, maxZoom);
  return null;
}

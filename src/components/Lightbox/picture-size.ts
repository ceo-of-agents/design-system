/* The sizes of a picture in the full-screen viewer, as scales of its natural size. Pure; not part of the package. */

export interface PictureSizeInput {
  /** Natural size in px. */
  width: number;
  height: number;
  /** The space the picture may fill, in px. */
  freeWidth: number;
  freeHeight: number;
  /** A vector picture grows past its natural size; a bitmap never does. */
  scalable: boolean;
}

export interface PictureSize {
  /** Scale that fits the whole picture in the free space. */
  fitted: number;
  /** Scale after the one zoom step. */
  zoomed: number;
  /** False when zooming would add 1 px or less. */
  canZoom: boolean;
}

/** Over this ratio a picture is very wide; under its inverse (1 to 2) very tall. */
const wideRatio = 3;
const tallRatio = 0.5;
const fillLimit = 3;
const step = 2;

export type PictureShape = 'wide' | 'tall' | 'regular';

export const pictureShape = (width: number, height: number): PictureShape => {
  const ratio = width / height;
  return ratio > wideRatio ? 'wide' : ratio < tallRatio ? 'tall' : 'regular';
};

export function pictureSize({ width, height, freeWidth, freeHeight, scalable }: PictureSizeInput): PictureSize {
  const limit = scalable ? Number.POSITIVE_INFINITY : 1;
  const byWidth = freeWidth / width;
  const byHeight = freeHeight / height;
  const fitted = Math.min(byWidth, byHeight, limit);
  // A very wide or very tall picture fills the free space with its short side, to be read by scrolling.
  const target = pictureShape(width, height) === 'regular' ? step * fitted : Math.min(Math.max(byWidth, byHeight), fillLimit * fitted);
  const zoomed = Math.max(fitted, Math.min(target, limit));
  return { fitted, zoomed, canZoom: (zoomed - fitted) * Math.max(width, height) > 1 };
}

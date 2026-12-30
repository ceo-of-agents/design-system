/** The label colors of a stream, in the order they are given out. Each maps to `color.stream.<name>.bg` (with hover and pressed) and `.fg`. */
export const streamColorNames = ['blue', 'pink', 'lime', 'fuchsia', 'navy', 'plum'] as const;

export type StreamColorName = (typeof streamColorNames)[number];

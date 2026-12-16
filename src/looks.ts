/** The ten department looks the app stores by name. Each maps to `color.look.<name>.bg` and `.glyph`. */
export const lookNames = ['neutral', 'steel', 'silver', 'blue', 'navy', 'pink', 'fuchsia', 'plum', 'lime', 'moss'] as const;

export type LookName = (typeof lookNames)[number];

import type { SVGProps } from 'react';
import { cx } from './refs';

/** Paths from src/icons/icons.svg (20 grid, open lines, 1.5 stroke, round caps, currentColor). */
const paths = {
  search: (
    <>
      <circle cx="9" cy="9" r="5.25" />
      <path d="M13 13l3.5 3.5" />
    </>
  ),
  close: <path d="M5 5l10 10M15 5L5 15" />,
  check: <path d="M4.5 10.5l3.5 3.5 7.5-8" />,
  'chevron-down': <path d="M5.5 8l4.5 4.5L14.5 8" />,
} as const;

export type GlyphName = keyof typeof paths;

export interface GlyphProps extends Omit<SVGProps<SVGSVGElement>, 'name' | 'children'> {
  name: GlyphName;
  /** Rendered size in the icon scale: 12, 16 or 20. Default 16. */
  size?: 12 | 16 | 20;
}

/** Decorative icon. The control that holds it carries the accessible name. */
export function Glyph({ name, size = 16, className, ...rest }: GlyphProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      focusable="false"
      className={cx('ds-glyph', `ds-glyph--${size}`, className)}
      {...rest}
    >
      {paths[name]}
    </svg>
  );
}

/** Spinner: a faint ring with a three-quarter arc. Still under reduced motion. */
export function ButtonSpinner({ className, ...rest }: Omit<SVGProps<SVGSVGElement>, 'children'>) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      focusable="false"
      className={cx('ds-button-spinner', className)}
      {...rest}
    >
      <circle className="ds-button-spinner__track" cx="10" cy="10" r="7" />
      <circle cx="10" cy="10" r="7" pathLength="100" strokeDasharray="75 25" />
    </svg>
  );
}

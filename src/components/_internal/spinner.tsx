import type { SVGProps } from 'react';
import { cx } from './refs';

/** Internal spinner: a faint ring with a three-quarter arc, in the current text colour. Decorative. */
export function SpinnerGlyph({ className, ...rest }: Omit<SVGProps<SVGSVGElement>, 'children'>) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className={cx('ds-spinner', className)} {...rest}>
      <circle className="ds-spinner__track" cx="10" cy="10" r="7" />
      <circle className="ds-spinner__arc" cx="10" cy="10" r="7" pathLength="100" strokeDasharray="75 25" />
    </svg>
  );
}

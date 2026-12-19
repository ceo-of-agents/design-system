import { forwardRef } from 'react';
import type { SVGProps } from 'react';
import { cx } from '../_internal/refs';
import { lucideLookIcons } from '../../icons/lucide-look-icons';

export interface LookIconProps extends Omit<SVGProps<SVGSVGElement>, 'name' | 'children' | 'ref'> {
  /** A name from `lookIconNames`. */
  name: string;
  /** Rendered size in the icon scale: 12, 16 or 20. Default 20. */
  size?: 12 | 16 | 20;
  /** Accessible name. Without one the icon is decorative and hidden from assistive technology. */
  label?: string;
}

/** One icon of the full set a look can use. Same look as `Icon`: open lines, round caps and joins, the current text colour. */
export const LookIcon = forwardRef<SVGSVGElement, LookIconProps>(function LookIcon({ name, size = 20, label, className, ...rest }, ref) {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const };
  return (
    <svg
      focusable="false"
      {...rest}
      {...a11y}
      ref={ref}
      viewBox="0 0 24 24"
      className={cx('ds-icon', 'ds-icon--grid-24', `ds-icon--${size}`, className)}
      dangerouslySetInnerHTML={{ __html: lucideLookIcons[name] ?? '' }}
    />
  );
});

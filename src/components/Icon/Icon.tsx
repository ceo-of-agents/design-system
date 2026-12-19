import { forwardRef } from 'react';
import type { SVGProps } from 'react';
import { cx } from '../_internal/refs';
import { icons, iconViewBox } from './icons';
import type { IconName } from './icons';

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name' | 'children' | 'ref'> {
  /** Icon name from the set (see Foundations / Icons). */
  name: IconName;
  /** Rendered size in the icon scale: 12, 16 or 20. The stroke scales with it. Default 16. */
  size?: 12 | 16 | 20;
  /**
   * Accessible name. With a label the icon is an image (`role="img"`, `aria-label`).
   * Without one it is decorative and hidden from assistive technology: the control that holds it carries the name.
   */
  label?: string;
}

/** One icon from the 20 px grid set: open lines, 1.5 stroke, round caps and joins, drawn in the current text colour. */
export const Icon = forwardRef<SVGSVGElement, IconProps>(function Icon(
  { name, size = 16, label, className, ...rest },
  ref,
) {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const };
  return (
    <svg
      focusable="false"
      {...rest}
      {...a11y}
      ref={ref}
      viewBox={iconViewBox[name as keyof typeof iconViewBox] ?? '0 0 20 20'}
      className={cx('ds-icon', `ds-icon--${size}`, name === 'read-ticks' && 'ds-icon--ticks', className)}
      dangerouslySetInnerHTML={{ __html: icons[name] }}
    />
  );
});

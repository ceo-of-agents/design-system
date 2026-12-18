import { forwardRef } from 'react';
import type { SVGProps } from 'react';
import { cx } from '../_internal/refs';

export type LogoSize = 32 | 40 | 48 | 64;

export interface LogoProps extends Omit<SVGProps<SVGSVGElement>, 'children' | 'ref' | 'width' | 'height'> {
  /** Side in px: 32 (`size.logo.mark`), 40 (`mark-md`), 48 (`mark-welcome`) or 64 (`mark-lg`). Default 32. */
  size?: LogoSize;
  /**
   * Accessible name ("CEO of Agents"). With a label the mark is an image; without one it is decorative and hidden
   * from assistive technology, for use beside the name or the title.
   */
  label?: string;
}

/** The flat logo mark: the tree of you, the chief of staff and the departments, drawn on the page with no tile. Brand artwork: its colours are fixed. */
export const Logo = forwardRef<SVGSVGElement, LogoProps>(function Logo({ size = 32, label, className, ...rest }, ref) {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const };
  return (
    <svg
      focusable="false"
      {...rest}
      {...a11y}
      ref={ref}
      viewBox="220 223 584 584"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cx('ds-logo', `ds-logo--${size}`, className)}
    >
      <g stroke="#64748B" strokeWidth="24">
        <path d="M512 362 L512 434" />
        <path d="M512 558 C512 636 312 612 312 688" />
        <path d="M512 558 L512 688" />
        <path d="M512 558 C512 636 712 612 712 688" />
      </g>
      <g stroke="#2DD4BF" strokeWidth="24">
        <path d="M232 736 L266 736" />
        <path d="M358 736 L466 736" />
        <path d="M558 736 L666 736" />
        <path d="M758 736 L792 736" />
        <circle cx="312" cy="736" r="44" />
        <circle cx="512" cy="736" r="44" />
        <circle cx="712" cy="736" r="44" />
      </g>
      <circle cx="512" cy="496" r="62" fill="#2DD4BF" stroke="none" />
      <circle cx="512" cy="300" r="62" fill="#A78BFA" stroke="none" />
    </svg>
  );
});

import { forwardRef } from 'react';
import type { HTMLAttributes } from 'react';
import { cx } from '../_internal/refs';

export interface DividerProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /**
   * Makes it a day or session divider: a rule, the label in small muted text, a rule (for example "12 December").
   * The label is text in the thread, not a heading. Without it the divider is a plain rule.
   */
  label?: string;
}

/** The one 1 px hairline between rows and sections. Try space first and add a rule only where space cannot separate. */
export const Divider = forwardRef<HTMLElement, DividerProps>(function Divider({ label, className, ...rest }, ref) {
  if (label) {
    return (
      <div {...rest} ref={ref as React.Ref<HTMLDivElement>} className={cx('ds-divider', 'ds-divider--day', className)}>
        <span className="ds-divider__rule" aria-hidden="true" />
        <span className="ds-divider__label">{label}</span>
        <span className="ds-divider__rule" aria-hidden="true" />
      </div>
    );
  }
  return <hr {...rest} ref={ref as React.Ref<HTMLHRElement>} className={cx('ds-divider', className)} />;
});

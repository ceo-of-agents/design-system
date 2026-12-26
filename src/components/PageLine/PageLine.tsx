import { forwardRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Button } from '../Button/Button';
import { cx } from '../_internal/refs';

export interface PageLineProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The sentence about the isolated page. It is always shown: a page can imitate the app. */
  isolated: ReactNode;
  /** "There is a new version". Without it the line has the sentence alone. */
  newVersion?: string;
  /** The label of the button after `newVersion`. */
  updateLabel?: string;
  onUpdate?: () => void;
}

/**
 * The line about a page: that it is isolated, and at the end that a new version is there, with its button. It wraps in a
 * narrow preview; in `ResultFullView` it is one line of a fixed height.
 */
export const PageLine = forwardRef<HTMLDivElement, PageLineProps>(function PageLine(
  { isolated, newVersion, updateLabel, onUpdate, className, ...rest },
  ref,
) {
  return (
    <div {...rest} ref={ref} className={cx('ds-page-line', className)}>
      <span className="ds-page-line__isolated">{isolated}</span>
      {/* Always in the page, so that a new version is announced when it arrives. */}
      <span className="ds-page-line__version" role="status">
        {newVersion ? (
          <>
            <span className="ds-page-line__text">{newVersion}</span>
            {updateLabel ? (
              <Button size="sm" variant="quiet" onClick={onUpdate}>
                {updateLabel}
              </Button>
            ) : null}
          </>
        ) : null}
      </span>
    </div>
  );
});

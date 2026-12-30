import { forwardRef } from 'react';
import type { HTMLAttributes } from 'react';
import { cx } from '../_internal/refs';

export interface SegmentedControlOption<T extends string = string> {
  value: T;
  /** One word, in sentence case. */
  label: string;
}

export interface SegmentedControlProps<T extends string = string> extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children' | 'aria-label'> {
  /** What is chosen ("Group by"). The accessible name of the group. */
  label: string;
  /** Two or three choices. More, or longer than a word each: use a `Select`. */
  options: ReadonlyArray<SegmentedControlOption<T>>;
  value: T;
  /** Called with a choice other than the current one. */
  onValueChange: (value: T) => void;
}

function SegmentedControlInner(
  { label, options, value, onValueChange, className, ...rest }: SegmentedControlProps,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  return (
    <div {...rest} ref={ref} role="group" aria-label={label} className={cx('ds-segmented', className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          className="ds-segmented__option"
          onClick={() => {
            if (option.value !== value) onValueChange(option.value);
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Two or three words side by side, one of them on: how a list is ordered or grouped. It changes the view, never navigates (that is `Tabs`). */
export const SegmentedControl = forwardRef(SegmentedControlInner) as <T extends string>(
  props: SegmentedControlProps<T> & React.RefAttributes<HTMLDivElement>,
) => React.ReactElement | null;

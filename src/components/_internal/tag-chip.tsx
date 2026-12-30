import { Chip } from '../Chip/Chip';
import { cx } from './refs';

export interface TagChipProps {
  children: string;
  /** With `label`: the chip is a button that calls this. */
  onClick?: () => void;
  /** Accessible name of that button. */
  label?: string;
  className?: string;
}

/** The tag of a waiting item: a neutral `Chip`, or the same chip as a button that opens what it names. */
export function TagChip({ children, onClick, label, className }: TagChipProps) {
  if (!onClick || !label) return <Chip className={className}>{children}</Chip>;
  return (
    <button type="button" className={cx('ds-chip', 'ds-chip--neutral', 'ds-chip--action', className)} aria-label={label} onClick={() => onClick()}>
      {children}
    </button>
  );
}

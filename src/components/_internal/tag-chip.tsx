import type { StreamColorName } from '../../stream-colors';
import { Chip } from '../Chip/Chip';
import { cx } from './refs';

export interface TagChipProps {
  children: string;
  /** With `label`: the chip is a button that calls this. */
  onClick?: () => void;
  /** Accessible name of that button. */
  label?: string;
  /** The fill of the button. Without it the button is a neutral outline. A still chip has no color. */
  color?: StreamColorName;
  className?: string;
}

/** The tag of a waiting item: a neutral `Chip`, or a button that opens what it names. */
export function TagChip({ children, onClick, label, color, className }: TagChipProps) {
  if (!onClick || !label) return <Chip className={className}>{children}</Chip>;
  return (
    <button type="button" className={cx('ds-chip', 'ds-chip--action', color ? `ds-chip--stream-${color}` : 'ds-chip--outline', className)} aria-label={label} onClick={() => onClick()}>
      <span className="ds-chip__label">{children}</span>
    </button>
  );
}

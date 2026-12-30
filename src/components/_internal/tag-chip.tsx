import { Chip } from '../Chip/Chip';
import type { LookName } from '../../looks';
import { LookDot } from './look-dot';
import { cx } from './refs';

export interface TagChipProps {
  children: string;
  /** With `label`: the chip is a button that calls this. */
  onClick?: () => void;
  /** Accessible name of that button. */
  label?: string;
  /** A dot in this look colour before the text. */
  dot?: LookName;
  className?: string;
}

/** The tag of a waiting item: a neutral `Chip`, or the same chip as a button that opens what it names. */
export function TagChip({ children, onClick, label, dot, className }: TagChipProps) {
  const content = <>{dot ? <LookDot look={dot} /> : null}{children}</>;
  if (!onClick || !label) return <Chip className={className}>{content}</Chip>;
  return (
    <button type="button" className={cx('ds-chip', 'ds-chip--neutral', 'ds-chip--action', className)} aria-label={label} onClick={() => onClick()}>
      {content}
    </button>
  );
}

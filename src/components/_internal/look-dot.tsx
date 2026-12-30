import type { LookName } from '../../looks';
import { cx } from './refs';

/** An 8 px dot in a look colour, for a thing the person tells apart by name first. Decorative: the name is always beside it. */
export function LookDot({ look, className }: { look: LookName; className?: string }) {
  return <span aria-hidden="true" className={cx('ds-look-dot', className)} style={{ backgroundColor: `var(--color-look-${look}-bg)` }} />;
}

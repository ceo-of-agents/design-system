import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { HTMLAttributes, ReactNode, TransitionEvent } from 'react';
import { Badge } from '../Badge/Badge';
import { Icon } from '../Icon/Icon';
import { cx } from '../_internal/refs';
import { useInert } from '../_internal/inert';

export interface PanelSectionProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  /** The section title, in sentence case. No uppercase label. */
  title: ReactNode;
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when not controlled. Default open. */
  defaultOpen?: boolean;
  /** Called with the next open state when the toggle is activated. */
  onOpenChange?: (open: boolean) => void;
  /** The count after the title. Omit it for a section without one. */
  count?: number;
  /**
   * `plain` (default) is a muted caption number. `badge` is the soft violet badge and means "waiting on you": use it only
   * for that count. The badge scales in once when the count changes, never on first paint.
   */
  countKind?: 'plain' | 'badge';
  /** Accessible name of the badge, with the number in it (for example "3 waiting on you"). Pass it with `countKind="badge"`. */
  countLabel?: string;
  /** Zero to two Icon buttons (size sm) after the count, for example "Expand" and "Open org chart". */
  actions?: ReactNode;
  /** `size.control.sm` high instead of `size.control.md`: the period row of a timeline. */
  compact?: boolean;
  /** The folded content. */
  children?: ReactNode;
}

/**
 * A toggle with a chevron and a title, a count, optional trailing Icon buttons, then the folded content. The fold answers the
 * click and nothing else. Collapsed content is `inert` while it folds and `hidden` once the fold ends, so it leaves the tab order.
 * Draw no rule under the header: space separates it.
 */
export const PanelSection = forwardRef<HTMLElement, PanelSectionProps>(function PanelSection(
  { title, open, defaultOpen = true, onOpenChange, count, countKind = 'plain', countLabel, actions, compact = false, className, children, ...rest },
  ref,
) {
  const base = useId();
  const titleId = `${base}-title`;
  const contentId = `${base}-content`;
  const [inner, setInner] = useState(defaultOpen);
  const expanded = open ?? inner;
  const [hiddenNow, setHiddenNow] = useState(!expanded);
  const content = useRef<HTMLDivElement | null>(null);
  useInert(content, !expanded);
  useLayoutEffect(() => {
    if (expanded) setHiddenNow(false);
  }, [expanded]);

  const previous = useRef(count);
  const badge = useRef<HTMLSpanElement | null>(null);
  const [popping, setPopping] = useState(false);
  useEffect(() => {
    if (previous.current !== count && countKind === 'badge') setPopping(true);
    previous.current = count;
  }, [count, countKind]);
  useEffect(() => {
    const el = badge.current;
    if (!popping || !el) return undefined;
    const done = () => setPopping(false);
    el.addEventListener('animationend', done, { once: true });
    return () => el.removeEventListener('animationend', done);
  }, [popping]);

  const toggle = () => {
    const next = !expanded;
    setInner(next);
    onOpenChange?.(next);
  };
  const showCount = count !== undefined && (countKind === 'plain' || count > 0);

  return (
    <section {...rest} ref={ref} aria-labelledby={titleId} className={cx('ds-panel-section', compact && 'ds-panel-section--compact', className)}>
      <div className={cx('ds-section-head', compact && 'ds-section-head--compact')}>
        <button type="button" className="ds-section-head__toggle" aria-expanded={expanded} aria-controls={contentId} onClick={toggle}>
          <Icon name="chevron-down" size={16} className="ds-section-head__chevron" />
          <span id={titleId} className="ds-section-head__title">
            {title}
          </span>
        </button>
        {showCount && countKind === 'badge' ? (
          <Badge ref={badge} tone="soft" role="img" aria-hidden={undefined} aria-label={countLabel} className={cx('ds-section-head__badge', popping && 'is-popping')}>
            {count}
          </Badge>
        ) : null}
        {showCount && countKind === 'plain' ? <span className="ds-section-head__count">{count}</span> : null}
        {actions ? <div className="ds-section-head__actions">{actions}</div> : null}
      </div>
      <div
        className={cx('ds-fold', expanded && 'is-open')}
        onTransitionEnd={(event: TransitionEvent<HTMLDivElement>) => {
          if (event.target === event.currentTarget && !expanded) setHiddenNow(true);
        }}
      >
        <div ref={content} id={contentId} hidden={hiddenNow} className="ds-fold__inner">
          {children}
        </div>
      </div>
    </section>
  );
});

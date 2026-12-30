import { forwardRef, useContext, useId, useLayoutEffect, useRef, useState } from 'react';
import type { HTMLAttributes, ReactNode, TransitionEvent } from 'react';
import { Badge, useCountMotion } from '../Badge/Badge';
import { Icon } from '../Icon/Icon';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx } from '../_internal/refs';
import { useInert } from '../_internal/inert';
import { InResizablePanelContext } from '../_internal/panel-resize';
import { useIsTruncated } from '../_internal/truncation';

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
   * for that count. The badge pops once when the count rises and crossfades when it falls, never on first paint and never as a loop.
   */
  countKind?: 'plain' | 'badge';
  /** Accessible name of the badge, with the number in it (for example "3 waiting on you"). Pass it with `countKind="badge"`. */
  countLabel?: string;
  /** Zero to two Icon buttons (size sm) after the count, for example "Expand" and "Open org chart". */
  actions?: ReactNode;
  /** A control of the content (how it is ordered or grouped), last in the header. It drops to a line of its own when the header has no room, and hides with the content. */
  control?: ReactNode;
  /** `size.control.sm` high instead of `size.control.md`: the period row of a timeline. */
  compact?: boolean;
  /** The folded content. */
  children?: ReactNode;
}

/**
 * A toggle with a chevron and a title, a count, optional trailing Icon buttons, then the folded content. The fold answers the
 * click and nothing else: it never animates on mount or when `open` or the content changes from outside. Collapsed content is `inert` while it folds and `hidden` once the fold ends, so it leaves the tab order.
 * Draw no rule under the header: space separates it.
 */
export const PanelSection = forwardRef<HTMLElement, PanelSectionProps>(function PanelSection(
  { title, open, defaultOpen = true, onOpenChange, count, countKind = 'plain', countLabel, actions, control, compact = false, className, children, ...rest },
  ref,
) {
  const base = useId();
  const titleId = `${base}-title`;
  const contentId = `${base}-content`;
  const [inner, setInner] = useState(defaultOpen);
  const expanded = open ?? inner;
  const [hiddenNow, setHiddenNow] = useState(!expanded);
  const content = useRef<HTMLDivElement | null>(null);
  // The fold animates only after a press of the toggle. A first paint, or a change of `open` that did not come from the
  // toggle (data arriving, a restored state), snaps: the content stays mounted either way, only its height changes.
  const [animating, setAnimating] = useState(false);
  // In a resizable side panel a cut title gets a tooltip with the whole of it.
  const inPanel = useContext(InResizablePanelContext);
  const [titleNode, setTitleNode] = useState<HTMLSpanElement | null>(null);
  const cut = useIsTruncated(inPanel ? titleNode : null, title);
  useInert(content, !expanded);
  useLayoutEffect(() => {
    if (expanded) setHiddenNow(false);
    else if (!animating) setHiddenNow(true);
  }, [expanded, animating]);

  // The badge answers any change of the waiting count: a pop when it rises, a crossfade when it falls (Badge rule).
  const countMotion = useCountMotion(count, countKind === 'badge');

  const toggle = () => {
    const next = !expanded;
    setAnimating(true);
    setInner(next);
    onOpenChange?.(next);
  };
  const showCount = count !== undefined && (countKind === 'plain' || count > 0);
  const toggleButton = (
    <button type="button" className="ds-section-head__toggle" aria-expanded={expanded} aria-controls={contentId} onClick={toggle}>
      <Icon name="chevron-down" size={16} className="ds-section-head__chevron" />
      <span ref={setTitleNode} id={titleId} className="ds-section-head__title">
        {title}
      </span>
    </button>
  );

  return (
    <section {...rest} ref={ref} aria-labelledby={titleId} className={cx('ds-panel-section', compact && 'ds-panel-section--compact', animating && 'is-animating', className)}>
      <div className={cx('ds-section-head', Boolean(control) && 'ds-section-head--control', compact && 'ds-section-head--compact')}>
        {inPanel ? (
          // Always wrapped here, so the button keeps focus when the title starts or stops being cut.
          <Tooltip content={title} forceOpen={cut ? undefined : false} className="ds-section-head__anchor">
            {toggleButton}
          </Tooltip>
        ) : (
          toggleButton
        )}
        {showCount && countKind === 'badge' ? (
          <Badge ref={countMotion.ref} tone="soft" role="img" aria-hidden={undefined} aria-label={countLabel} className={cx('ds-section-head__badge', countMotion.className)}>
            {count}
          </Badge>
        ) : null}
        {showCount && countKind === 'plain' ? <span className="ds-section-head__count">{count}</span> : null}
        {actions ? <div className="ds-section-head__actions">{actions}</div> : null}
        {control && expanded ? <div className="ds-section-head__control">{control}</div> : null}
      </div>
      <div
        className={cx('ds-fold', expanded && 'is-open')}
        onTransitionEnd={(event: TransitionEvent<HTMLDivElement>) => {
          if (event.target !== event.currentTarget) return;
          if (!expanded) setHiddenNow(true);
          setAnimating(false);
        }}
      >
        <div ref={content} id={contentId} hidden={hiddenNow} className="ds-fold__inner">
          <div className="ds-fold__body">{children}</div>
        </div>
      </div>
    </section>
  );
});

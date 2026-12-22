import { forwardRef, useCallback, useLayoutEffect, useRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { tokens } from '../../generated/tokens';
import { durationMs, usePrefersReducedMotion, usePresence } from '../_internal/motion';
import { cx } from '../_internal/refs';

export type BannerTone = 'warning' | 'danger' | 'neutral';

export interface BannerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role'> {
  /**
   * `warning` (default) is a prerequisite or caution. `danger` is a failure (sync failed, process stopped, usage limit).
   * `neutral` is a notice ("3 handoff notes waiting"). Never use a banner for success: that is a toast.
   */
  tone?: BannerTone;
  /** What happened, in one or two sentences. The action is the one fix. */
  children: ReactNode;
  /**
   * A title line above the text. The icon and the buttons then sit on this first line, centred on it. The buttons drop to
   * their own row below the text, aligned with the title, when the banner is narrower than `size.chat.min` or the title
   * would wrap beside them.
   */
  heading?: ReactNode;
  /**
   * Extra content, usually a `Disclosure` with a raw error, on its own row under the message and the buttons. It runs from
   * the start of the message to the banner's end padding, and the icon and the buttons then line up with the first line. In a
   * banner narrower than `size.chat.min` the buttons take their own row between the message and this content.
   */
  details?: ReactNode;
  /** Label of the quiet button: the fix ("Check again", "Ask"). Pair every banner with a fix. */
  actionLabel?: string;
  /** Called when the action is pressed. */
  onAction?: () => void;
  /** Puts the action in its loading state while the fix runs. */
  actionBusy?: boolean;
  /**
   * Label of a second quiet action, drawn after the first ("Dismiss", "Use the new one"). A banner has at most two buttons:
   * use this or `primaryLabel`, not both.
   */
  secondaryLabel?: string;
  /** Called when the second quiet action is pressed. */
  onSecondary?: () => void;
  /** Puts the second quiet action in its loading state while it runs. */
  secondaryBusy?: boolean;
  /** Label of a second action, drawn after the quiet one as the one primary small button ("Install"). Only when the state has a clear next step. */
  primaryLabel?: string;
  /** Called when the primary action is pressed. */
  onPrimary?: () => void;
  /** Puts the primary action in its loading state while it runs. */
  primaryBusy?: boolean;
  /**
   * `alert` for a banner inserted while the person is in the view; `status` (default) for one present on load.
   * It sets the ARIA role.
   */
  role?: 'alert' | 'status';
  /**
   * Whether the banner is shown. It enters by opening its height (fold, move) while it fades in (appear); when `open`
   * turns false it fades out (fast, exit) and then its height closes (fold, move), so the content below follows without a jump.
   * Default true. Under reduced motion it appears and goes at once (one-frame fade).
   */
  open?: boolean;
}

/** The width below which a titled banner, or one with details, puts its actions on their own row: `size.chat.min`. */
const stackBelow = parseInt(tokens.size.chat.min.value, 10);

/**
 * Decides whether the actions of a titled banner, or of one with details, drop below the text: the banner is narrower than
 * `size.chat.min`, or the title does not fit on one line beside the actions. It tries the one-line layout first (the `data-stacked` attribute is
 * set on the element, outside React's render, so the measure and the paint agree) and re-runs when the banner resizes.
 */
function useStackedActions(enabled: boolean, watch: unknown) {
  const root = useRef<HTMLDivElement | null>(null);
  const measure = useCallback(() => {
    const el = root.current;
    if (!el) return;
    el.removeAttribute('data-stacked');
    const title = el.querySelector<HTMLElement>('.ds-banner__title');
    const narrow = el.getBoundingClientRect().width < stackBelow;
    const wraps = title ? title.scrollWidth > title.clientWidth : false;
    if (narrow || wraps) el.setAttribute('data-stacked', 'true');
  }, []);
  useLayoutEffect(() => {
    if (!enabled) {
      root.current?.removeAttribute('data-stacked');
      return undefined;
    }
    measure();
    const el = root.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [enabled, measure, watch]);
  return root;
}

const iconFor = { warning: 'alert', danger: 'alert', neutral: 'info' } as const;

/** A message in its container, never floating: an icon, the text, a quiet small button and, when the state has a next step, one primary small button after it. Status is never colour alone. */
export const Banner = forwardRef<HTMLDivElement, BannerProps>(function Banner(
  {
    tone = 'warning',
    children,
    heading,
    details,
    actionLabel,
    onAction,
    actionBusy = false,
    secondaryLabel,
    onSecondary,
    secondaryBusy = false,
    primaryLabel,
    onPrimary,
    primaryBusy = false,
    role = 'status',
    open = true,
    className,
    ...rest
  },
  ref,
) {
  const reduced = usePrefersReducedMotion();
  const { mounted, leaving } = usePresence(open, reduced ? 0 : durationMs('fast') + durationMs('fold'));
  const hasActions = Boolean(actionLabel || secondaryLabel || primaryLabel);
  const titled = Boolean(heading);
  const root = useStackedActions((titled || Boolean(details)) && hasActions, `${String(heading)}|${actionLabel}|${secondaryLabel}|${primaryLabel}`);
  const setRef = (node: HTMLDivElement | null) => {
    root.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };
  const actions = hasActions ? (
    <span className="ds-banner__actions">
      {actionLabel ? (
        <Button size="sm" variant="quiet" loading={actionBusy} onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
      {secondaryLabel ? (
        <Button size="sm" variant="quiet" loading={secondaryBusy} onClick={onSecondary}>
          {secondaryLabel}
        </Button>
      ) : null}
      {primaryLabel ? (
        <Button size="sm" variant="primary" loading={primaryBusy} onClick={onPrimary}>
          {primaryLabel}
        </Button>
      ) : null}
    </span>
  ) : null;
  // The height the open and close animations run to, measured once the banner is in the page (and again as it starts to leave).
  useLayoutEffect(() => {
    const el = root.current;
    if (el && mounted) el.style.setProperty('--ds-banner-height', `${el.scrollHeight}px`);
  }, [mounted, leaving, root]);
  const detailsRow = details ? <div className="ds-banner__details">{details}</div> : null;
  if (!mounted) return null;
  return (
    <div
      {...rest}
      ref={setRef}
      role={role}
      {...(leaving ? { inert: '' } : {})}
      className={cx('ds-banner', `ds-banner--${tone}`, leaving && 'is-leaving', titled ? 'ds-banner--titled' : null, titled && hasActions ? 'ds-banner--actions' : null, detailsRow && 'ds-banner--details', className)}
    >
      <Icon name={iconFor[tone]} size={16} className="ds-banner__icon" />
      {titled ? (
        <>
          <span className="ds-banner__title">{heading}</span>
          {actions}
          <span className="ds-banner__text">{children}</span>
        </>
      ) : (
        <>
          <span className="ds-banner__text">{children}</span>
          {actions}
        </>
      )}
      {detailsRow}
    </div>
  );
});

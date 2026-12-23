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
   * would wrap beside them. Buttons under the text are always 8 px below it, and any `details` 12 px below them.
   */
  heading?: ReactNode;
  /**
   * Extra content, usually a `Disclosure` with a raw error, on its own row under the message and the buttons. It runs from
   * the start of the message to the banner's end padding, and the icon and the buttons then line up with the first line. In a
   * banner narrower than `size.chat.min` the buttons take their own row between the message and this content. Whenever the
   * buttons sit under the text, they are 8 px below it and this content is 12 px below them.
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
   * In a banner narrower than `size.chat.min`, two buttons always take their own row under the text, aligned with its start,
   * with or without a `heading`. Buttons under the text, one or two, are 8 px below it and any `details` 12 px below them.
   */
  secondaryLabel?: string;
  /** Called when the second quiet action is pressed. */
  onSecondary?: () => void;
  /** Puts the second quiet action in its loading state while it runs. */
  secondaryBusy?: boolean;
  /**
   * Label of a second action, drawn after the quiet one as the one primary small button ("Install"). Only when the state has a clear next step.
   * With `actionLabel` it makes two buttons, which sit under the text in a narrow banner as `secondaryLabel` says.
   */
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

/** The width below which a banner can put its actions on their own row: `size.chat.min`. */
const stackBelow = parseInt(tokens.size.chat.min.value, 10);

/**
 * Decides where the actions sit, for a titled banner, one with details or one with two actions. Narrower than
 * `size.chat.min` they drop below the text (`data-stacked`): the width alone decides. Wider, only a titled banner can
 * stack, when its title does not fit on one line beside the actions: it tries that line first. Every stacked banner has the
 * same spacing: 8 px from text to actions, 12 px from actions to details. The attribute is set on the element, outside
 * React's render, so the measure and the paint agree. It measures again when the banner resizes or `watch` changes.
 */
function useStackedActions(enabled: boolean, watch: unknown) {
  const root = useRef<HTMLDivElement | null>(null);
  const measure = useCallback(() => {
    const el = root.current;
    if (!el) return;
    const narrow = el.getBoundingClientRect().width < stackBelow;
    const title = narrow ? null : el.querySelector<HTMLElement>('.ds-banner__title');
    // The title keeps to one line only while the actions are beside it.
    if (title) el.removeAttribute('data-stacked');
    setFlag(el, 'data-stacked', narrow || (title !== null && title.scrollWidth > title.clientWidth));
  }, []);
  useLayoutEffect(() => {
    if (!enabled) {
      root.current?.removeAttribute('data-stacked');
      return undefined;
    }
    measure();
    const el = root.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    let frame = 0;
    const layout = () => el.hasAttribute('data-stacked');
    const observer = new ResizeObserver(() => {
      const before = layout();
      measure();
      if (layout() === before) return;
      // Moving the buttons changes the height of the observed banner during its own notification, which the browser
      // reports as a loop error. Stop observing and start again on the next frame.
      observer.disconnect();
      frame = requestAnimationFrame(() => observer.observe(el));
    });
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [enabled, measure, watch]);
  return root;
}

function setFlag(el: HTMLElement, name: string, on: boolean) {
  if (on) el.setAttribute(name, 'true');
  else el.removeAttribute(name);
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
  const twoActions = [actionLabel, secondaryLabel, primaryLabel].filter(Boolean).length === 2;
  const root = useStackedActions(
    mounted && hasActions && (titled || Boolean(details) || twoActions),
    `${String(heading)}|${actionLabel}|${secondaryLabel}|${primaryLabel}`,
  );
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

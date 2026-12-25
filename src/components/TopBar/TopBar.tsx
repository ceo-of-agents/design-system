import { forwardRef, useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Counter } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Disclosure } from '../Disclosure/Disclosure';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Popover } from '../Popover/Popover';
import { Tooltip } from '../Tooltip/Tooltip';
import { getFocusable } from '../_internal/focus-trap';
import { cx } from '../_internal/refs';
import { useIsTruncated } from '../_internal/truncation';
import { tokens } from '../../tokens';

export interface PluginStatus {
  /**
   * The label text, composed by the caller ("ceo-of-agents v0.45.2, up to date"). A narrow bar cuts it with an ellipsis,
   * down to nothing, before the org name gives way. The whole text stays in the page. While cut, it has a native `title`
   * (pointer only), or with `details` the opened panel shows it.
   */
  text: string;
  /** `error` draws the alert icon and the danger text with a `role="alert"`. `updated` draws the check. */
  state?: 'idle' | 'updating' | 'updated' | 'error';
  /** The running step, a polite status next to the button while updating. Cut like `text`, with a native `title`. */
  step?: string;
  /** With a `step`, the step takes the place of `text` instead of showing next to it. */
  stepReplacesText?: boolean;
  /** The Update or Retry button. Absent when there is nothing to do. */
  action?: { label: string; loadingLabel?: string; onClick?: () => void };
  /**
   * A "Details" disclosure for a failed command. While `text` is cut, the opened panel shows it in full above these
   * details. Without `details` a cut text has only a native `title` (no keyboard way to read it).
   */
  details?: { label: string; text: string };
}

/** One pending update: of the app, or of a tool it uses. */
export interface AppUpdate {
  state: 'available' | 'downloading' | 'ready' | 'error';
  /** Button label ("Update app", "Restart to update", "Try again"). */
  label?: string;
  /** Status text while downloading, or the error text. A narrow bar cuts it, with a native `title` while cut. */
  text?: string;
  /** Shown under the button on hover and keyboard focus, in any state (why it failed, what is waiting). */
  tooltip?: string;
  onClick?: () => void;
  /** The button also opens a `Popover`. */
  popover?: {
    title: string;
    /** Accessible name of the popover. Default: the title. */
    label?: string;
    children?: ReactNode;
    actions?: ReactNode;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
  };
}

export interface TopBarProps {
  /** The org name. It truncates, and the full name is in the native `title`. Inline formatting is allowed when `orgTitle` gives the plain text. */
  orgName: ReactNode;
  /** Plain text for the native `title` when `orgName` is not a string. */
  orgTitle?: string;
  plugin?: PluginStatus;
  /** The slot for one update, of the app or of a tool it uses. Absent when there is none. */
  appUpdate?: AppUpdate;
  /**
   * Usage chips: a `UsageChip`. With three windows, in a bar whose content is under `size.breakpoint.topbar-compact`,
   * the windows that have a `shortText` show it whenever there is no room: with the full chips and every status text
   * given up, the org name would still be cut. So a status text gives way first, then the chips, then the name.
   */
  usage?: ReactNode;
  /** The health control: a `HealthPopover`. */
  health?: ReactNode;
  /** The toggle of the scheduled tasks view, before the org chart one. */
  scheduled?: { label: string; icon: ReactNode; pressed: boolean; onClick?: () => void };
  orgChart?: { label: string; icon: ReactNode; pressed: boolean; onClick?: () => void };
  sidePanel?: {
    /** "Hide side panel" or "Show side panel": the label changes with the state. */
    label: string;
    icon: ReactNode;
    expanded: boolean;
    controls?: string;
    /** Items waiting while the panel is hidden: the Badge on the corner. */
    waiting?: number;
    /** Name of the Badge ("3 waiting on you"). */
    waitingLabel?: string;
    /** The shortcut that toggles the panel, in plain words ("Cmd+Option+S"). With it the button has a tooltip: the label and the shortcut. */
    shortcut?: string;
    onClick?: () => void;
  };
  /** Keep the start of the bar clear of the macOS window buttons in a frameless window (default false; leave it off on Windows). The bar is always a window drag region, with its controls excluded. */
  windowButtonsInset?: boolean;
  className?: string;
}

/** A status text of a slot and whether the bar cuts it. */
function useCutText(text: string | undefined) {
  const [node, setNode] = useState<HTMLSpanElement | null>(null);
  const truncated = useIsTruncated(node, text);
  // The last measure outlives the element: without an element nothing is cut.
  return { ref: setNode, cut: node !== null && truncated };
}

interface StatusTextProps {
  text: string | undefined;
  textRef: (node: HTMLSpanElement | null) => void;
  /** `alert` for an error, `status` for a polite running text. */
  role?: 'alert' | 'status';
  /** Stays at its size while the text gives way. */
  icon?: 'alert' | 'check';
  /** On the outer element, so the icon still answers the pointer when the text is down to nothing. */
  title?: string;
}

/** A text in the bar: the icon stays, the text gives way. */
function StatusText({ text, textRef, role, icon, title }: StatusTextProps) {
  return (
    <span role={role} aria-live={role === 'status' ? 'polite' : undefined} className="ds-topbar__plugin-text" title={title}>
      {icon ? <Icon name={icon} size={12} /> : null}
      <span ref={textRef} className="ds-topbar__message">
        {text}
      </span>
    </span>
  );
}

function Plugin({ plugin }: { plugin: PluginStatus }) {
  const state = plugin.state ?? 'idle';
  const updating = state === 'updating';
  const stepOnly = Boolean(plugin.step && plugin.stepReplacesText);
  const label = useCutText(plugin.text);
  const step = useCutText(plugin.step);
  // With `details` the opened panel holds the cut text, so it needs no native `title`.
  const title = label.cut && !plugin.details ? plugin.text : undefined;
  return (
    <div className={cx('ds-topbar__plugin', state === 'error' && 'is-error')}>
      {/* The key gives an error its own element: an added `role="alert"` may not be announced. */}
      {stepOnly ? null : state === 'error' ? (
        <StatusText key="error" role="alert" icon="alert" text={plugin.text} textRef={label.ref} title={title} />
      ) : (
        <StatusText key="label" icon={state === 'updated' ? 'check' : undefined} text={plugin.text} textRef={label.ref} title={title} />
      )}
      {plugin.step ? <StatusText key="step" role="status" text={plugin.step} textRef={step.ref} title={step.cut ? plugin.step : undefined} /> : null}
      {plugin.details ? (
        <Disclosure className="ds-topbar__details" label={plugin.details.label}>
          <div className="ds-topbar__panel">
            {label.cut ? <p className="ds-topbar__panel-message">{plugin.text}</p> : null}
            <pre>{plugin.details.text}</pre>
          </div>
        </Disclosure>
      ) : null}
      {plugin.action ? (
        <Button size="sm" variant="quiet" loading={updating} onClick={plugin.action.onClick}>
          {updating && plugin.action.loadingLabel ? plugin.action.loadingLabel : plugin.action.label}
        </Button>
      ) : null}
    </div>
  );
}

interface UpdateTriggerProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  update: AppUpdate;
}

/** The update button in its tooltip. `Popover` clones it, so the props it adds go on to the button. */
const UpdateTrigger = forwardRef<HTMLButtonElement, UpdateTriggerProps>(function UpdateTrigger(
  { update, onClick, 'aria-haspopup': hasPopup, 'aria-expanded': expanded, 'aria-controls': controls, ...rest },
  ref,
) {
  const downloading = update.state === 'downloading';
  const popup = update.popover ? { 'aria-haspopup': hasPopup, 'aria-expanded': expanded, 'aria-controls': controls } : null;
  return (
    <Tooltip content={update.tooltip} placement="bottom" describes={Boolean(update.tooltip)} forceOpen={update.tooltip ? undefined : false}>
      <Button {...rest} {...popup} ref={ref} size="sm" variant="quiet" loading={downloading} aria-disabled={downloading || undefined} onClick={onClick}>
        {update.label}
      </Button>
    </Tooltip>
  );
});

/** Keeps focus in the bar when `slot` leaves it while holding focus. */
function handOverFocus(slot: HTMLElement) {
  const bar = slot.closest('header');
  if (!bar || !slot.contains(document.activeElement)) return;
  const others = getFocusable(bar).filter((element) => !slot.contains(element));
  const next =
    others.find((element) => slot.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) ?? others[others.length - 1];
  // After the removal, and only if focus was really lost.
  queueMicrotask(() => {
    if (next?.isConnected && (!document.activeElement || document.activeElement === document.body)) next.focus();
  });
}

function Update({ update }: { update: AppUpdate }) {
  const { popover } = update;
  const slot = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  // `Popover` stays in the tree with or without `popover`, so the button is never remounted.
  const [ownOpen, setOwnOpen] = useState<boolean | null>(null);
  if (!popover && ownOpen !== null) setOwnOpen(null);
  const open = popover ? (popover.open ?? ownOpen ?? popover.defaultOpen ?? false) : false;
  const setOpen = (next: boolean) => {
    if (!popover) return;
    setOwnOpen(next);
    popover.onOpenChange?.(next);
  };
  // The last one given still fills the surface while it fades out.
  const last = useRef(popover);
  if (popover) last.current = popover;
  const shown = last.current;

  useLayoutEffect(() => {
    const node = slot.current;
    return () => {
      if (node) handOverFocus(node);
    };
  }, []);
  const hasPopover = Boolean(popover);
  useLayoutEffect(() => {
    if (!hasPopover && slot.current?.querySelector('[role="dialog"]')?.contains(document.activeElement)) button.current?.focus();
  }, [hasPopover]);

  const status = useCutText(update.text);
  const title = status.cut ? update.text : undefined;

  return (
    <div ref={slot} className={cx('ds-topbar__plugin', update.state === 'error' && 'is-error')}>
      {update.state === 'error' ? (
        <StatusText key="error" role="alert" icon="alert" text={update.text} textRef={status.ref} title={title} />
      ) : update.state === 'downloading' ? (
        <StatusText key="progress" role="status" text={update.text} textRef={status.ref} title={title} />
      ) : null}
      <Popover
        title={shown?.title ?? ''}
        label={shown?.label ?? shown?.title ?? ''}
        actions={shown?.actions}
        open={open}
        onOpenChange={setOpen}
        align="end"
        trigger={<UpdateTrigger ref={button} update={update} onClick={update.onClick} />}
      >
        {shown?.children}
      </Popover>
    </div>
  );
}

const SHORT_USAGE_BELOW = parseInt(tokens.size.breakpoint['topbar-compact'].value, 10);

/** Whether the name has its ellipsis. The range catches a cut under one pixel, which the integer sizes round away. */
function isNameCut(name: Element) {
  if (name.scrollWidth > name.clientWidth) return true;
  const text = document.createRange();
  text.selectNodeContents(name);
  // jsdom has no layout, and no rectangle on a range.
  const width = text.getBoundingClientRect?.().width ?? 0;
  return width - name.getBoundingClientRect().width > 0.02;
}

/** Shows the short usage texts when the full ones leave no room for the org name. CSS cannot tell: it depends on the content. */
function useShortUsage() {
  const ref = useRef<HTMLElement>(null);
  const measure = useCallback(() => {
    const bar = ref.current;
    const name = bar?.querySelector('.ds-topbar__title');
    if (!bar || !name) return;
    // Always measured with the full texts, so the result never depends on the current one. Done before paint.
    bar.removeAttribute('data-short-usage');
    if (!bar.querySelector('.ds-usage-chip__chip:nth-child(3)') || !bar.querySelector('.ds-usage-chip__short')) return;
    const style = getComputedStyle(bar);
    const width = bar.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
    // The status texts shrink to nothing before the name does, and controls leave the bar only once the name is gone.
    if (width < SHORT_USAGE_BELOW && isNameCut(name)) bar.setAttribute('data-short-usage', '');
  }, []);
  // After every render of the bar.
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    const bar = ref.current;
    if (!bar) return undefined;
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    resize?.observe(bar);
    // A slot such as `usage` can re-render on its own. Attributes are not watched: `measure` sets one.
    const content = new MutationObserver(measure);
    content.observe(bar, { subtree: true, childList: true, characterData: true });
    const fonts = typeof document === 'undefined' ? undefined : document.fonts;
    let live = true;
    void fonts?.ready.then(() => {
      if (live) measure();
    });
    fonts?.addEventListener?.('loadingdone', measure);
    return () => {
      live = false;
      resize?.disconnect();
      content.disconnect();
      fonts?.removeEventListener?.('loadingdone', measure);
    };
  }, [measure]);
  return ref;
}

/** The top bar: org name on the left, status and toggles on the right. A `<header>`. */
export function TopBar({ orgName, orgTitle, plugin, appUpdate, usage, health, scheduled, orgChart, sidePanel, windowButtonsInset = false, className }: TopBarProps) {
  const showBadge = sidePanel && !sidePanel.expanded && (sidePanel.waiting ?? 0) > 0;
  const sideButton = sidePanel ? (
    <IconButton
      size="sm"
      label={sidePanel.label}
      aria-expanded={sidePanel.expanded}
      aria-controls={sidePanel.controls ?? 'side-panel'}
      onClick={sidePanel.onClick}
    >
      {sidePanel.icon}
    </IconButton>
  ) : null;
  const bar = useShortUsage();
  const hasError = plugin?.state === 'error' || appUpdate?.state === 'error';
  return (
    <header ref={bar} className={cx('ds-topbar', windowButtonsInset && 'has-window-inset', className)}>
      <h2 className="ds-topbar__title" title={typeof orgName === 'string' ? orgName : orgTitle}>
        {orgName}
      </h2>
      <div className={cx('ds-topbar__right', hasError && 'has-error')}>
        {plugin ? <Plugin plugin={plugin} /> : null}
        {appUpdate ? <Update update={appUpdate} /> : null}
        {usage}
        {health}
        {scheduled ? (
          <IconButton size="sm" label={scheduled.label} toggled={scheduled.pressed} onClick={scheduled.onClick}>
            {scheduled.icon}
          </IconButton>
        ) : null}
        {orgChart ? (
          <IconButton size="sm" label={orgChart.label} toggled={orgChart.pressed} onClick={orgChart.onClick}>
            {orgChart.icon}
          </IconButton>
        ) : null}
        {sidePanel ? (
          <span className="ds-topbar__side">
            {sideButton && sidePanel.shortcut ? (
              <Tooltip content={sidePanel.label} shortcut={sidePanel.shortcut} placement="bottom">
                {sideButton}
              </Tooltip>
            ) : (
              sideButton
            )}
            {showBadge ? (
              <Counter count={sidePanel.waiting ?? 0} ring role="img" aria-hidden={undefined} aria-label={sidePanel.waitingLabel} className="ds-topbar__badge" />
            ) : null}
          </span>
        ) : null}
      </div>
    </header>
  );
}

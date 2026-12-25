import { forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FocusEvent, HTMLAttributes, MouseEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { IconButton } from '../IconButton/IconButton';
import { Tooltip } from '../Tooltip/Tooltip';
import { aboveLayersAttribute, enterAboveLayers, isAboveLayers, keepLayerFocus, leaveAboveLayers } from '../_internal/focus-trap';
import { durationMs } from '../_internal/motion';
import { cx } from '../_internal/refs';

export type ToastTone = 'plain' | 'success' | 'error' | 'notice';

export interface ToastProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role'> {
  /**
   * `plain` and `notice` have no mark. `success` shows the done check and is the one place the success hue appears.
   * `error` shows the alert mark (text stays primary), is announced at once (`role="alert"`) and stays until dismissed.
   */
  tone?: ToastTone;
  /** The sentence. Repeat the verb of the action ("Approved"); no apology. With `heading`, the description under it. */
  children: ReactNode;
  /** A title line above the description. The mark then sits on this first line; without it, on the last line of the text. */
  heading?: ReactNode;
  /** Label of the action button: "Undo" on a reversible success, "Try again" on an error. */
  actionLabel?: string;
  /** Called when the action is pressed; the toast then dismisses. */
  onAction?: () => void;
  /** Draws the action as an icon button named by `actionLabel`, with the label in a Tooltip, instead of a text button (for a link action such as "Open the chat"). */
  actionIcon?: IconName;
  /** Accessible name of the dismiss button. The button shows when this is set. */
  dismissLabel?: string;
  /**
   * Makes the whole toast pressable (for example to go to the chat it is about). A button named by `openLabel` covers the toast;
   * the action and dismiss buttons stay separate and never call it. Not set: the toast looks and behaves as before.
   */
  onOpen?: () => void;
  /** Accessible name of the open button (for example "Open the chat"). Needed with `onOpen`. */
  openLabel?: string;
  /** Called when the toast should go: the dismiss button, the action, or the timer. */
  onDismiss?: () => void;
  /**
   * Milliseconds before `onDismiss` is called by the timer. Leave it out for a toast that stays. A toast with an action
   * stays at least the undo duration token (4 s); an error never times out. Every toast pauses while hovered or focused.
   */
  duration?: number;
}

const undoMs = durationMs('undo');

/** One toast on the overlay surface. See `ToastStack` for the region that holds several. */
export const Toast = forwardRef<HTMLDivElement, ToastProps>(function Toast(
  { tone = 'plain', children, heading, actionLabel, onAction, actionIcon, dismissLabel, onDismiss, onOpen, openLabel, duration, className, onMouseEnter, onMouseLeave, onFocus, onBlur, ...rest },
  ref,
) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const effective = tone === 'error' || duration === undefined ? undefined : actionLabel ? Math.max(duration, undoMs) : duration;
  const remaining = useRef(effective);
  const startedAt = useRef(0);
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  useLayoutEffect(() => {
    remaining.current = effective;
  }, [effective]);
  useEffect(() => {
    if (effective === undefined || paused) return undefined;
    startedAt.current = Date.now();
    const timer = setTimeout(() => dismissRef.current?.(), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = (remaining.current ?? 0) - (Date.now() - startedAt.current);
    };
  }, [effective, paused]);

  const mark = tone === 'success' ? 'check' : tone === 'error' ? 'alert' : null;
  return (
    <div
      {...rest}
      ref={ref}
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx('ds-toast', `ds-toast--${tone}`, heading ? 'ds-toast--titled' : null, onOpen && 'ds-toast--openable', className)}
      onMouseEnter={(event) => {
        onMouseEnter?.(event);
        setHovered(true);
      }}
      onMouseLeave={(event) => {
        onMouseLeave?.(event);
        setHovered(false);
      }}
      onFocus={(event: FocusEvent<HTMLDivElement>) => {
        onFocus?.(event);
        setFocused(true);
      }}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      {onOpen ? <button type="button" className="ds-toast__open" aria-label={openLabel} onClick={onOpen} /> : null}
      {mark ? (
        <span className="ds-toast__mark" aria-hidden="true">
          <Icon name={mark} size={16} />
        </span>
      ) : null}
      <span className="ds-toast__text">
        {heading ? <span className="ds-toast__title">{heading}</span> : null}
        {heading ? <span className="ds-toast__body">{children}</span> : children}
      </span>
      {actionLabel && actionIcon ? (
        <Tooltip content={actionLabel}>
          <IconButton
            size="sm"
            label={actionLabel}
            className="ds-toast__action"
            onClick={() => {
              onAction?.();
              onDismiss?.();
            }}
          >
            <Icon name={actionIcon} size={16} />
          </IconButton>
        </Tooltip>
      ) : actionLabel ? (
        <Button
          size="sm"
          variant={tone === 'error' ? 'quiet' : 'ghost'}
          onClick={() => {
            onAction?.();
            onDismiss?.();
          }}
        >
          {actionLabel}
        </Button>
      ) : null}
      {dismissLabel ? (
        <IconButton size="sm" label={dismissLabel} onClick={onDismiss} className="ds-toast__close">
          <Icon name="close" size={16} />
        </IconButton>
      ) : null}
    </div>
  );
});

export interface ToastData {
  /** Stable id of the toast. */
  id: string;
  /** Tone: see `Toast`. */
  tone?: ToastTone;
  /** The sentence. */
  text: ReactNode;
  /** Action label ("Undo", "Try again"). */
  actionLabel?: string;
  /** Called when the action is pressed. */
  onAction?: () => void;
  /** Draws the action as an icon button with a Tooltip; see `Toast`. */
  actionIcon?: IconName;
  /** Makes the whole toast pressable, for example to go to the chat it is about; see `Toast`. */
  onOpen?: () => void;
  /** Accessible name of the open button. Needed with `onOpen`. */
  openLabel?: string;
  /** Milliseconds before it goes by itself; see `Toast`. */
  duration?: number;
}

export interface ToastStackProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Toasts in arrival order, oldest first. The newest sits nearest the window edge. */
  toasts: ToastData[];
  /** Called with the id when a toast should go. The app removes it from `toasts`. */
  onDismiss: (id: string) => void;
  /** Accessible name of the region (for example "Notifications"). */
  label: string;
  /** Accessible name of each dismiss button. Errors always show one; others show it only when `dismissAll` is set. */
  dismissLabel: string;
  /** Shows a dismiss button on every toast, not only errors. */
  dismissAll?: boolean;
  /** How many toasts show at once. Older ones wait out of view and return as room frees. Default 3. */
  max?: number;
  /** Draws the stack in place instead of fixed bottom right. For documentation grids. */
  inline?: boolean;
}

interface Slot {
  seq: number;
  toast: ToastData;
  leaving: boolean;
}

/** After the commit, so that a focus the app moved in the same action is seen and left alone. */
function returnLostFocus() {
  queueMicrotask(() => {
    if (!document.activeElement || document.activeElement === document.body) leaveAboveLayers();
  });
}

const exitMs = durationMs('fast');
const foldMs = durationMs('fold');

/**
 * The toast region: `role="region"` with a label, fixed bottom right, newest nearest the edge, at most three at a time.
 * Unless `inline`, it renders at the end of `document.body` (in place on the server and in the first render), so it works over an
 * open modal layer too: its buttons take presses and are in the layer's Tab order, after the layer's own.
 */
export function ToastStack({ toasts, onDismiss, label, dismissLabel, dismissAll = false, max = 3, inline = false, className, onMouseDown, ...rest }: ToastStackProps) {
  // The server and the first render draw in place; then the region moves to body, out of what a modal layer makes inert.
  const [portal, setPortal] = useState(false);
  useLayoutEffect(() => setPortal(!inline), [inline]);
  // The id of the toast that holds focus. A removal fires no React blur, so it is still set when that toast goes.
  const held = useRef<string | null>(null);
  useLayoutEffect(
    () => () => {
      if (held.current !== null) returnLostFocus();
    },
    [],
  );
  const seqs = useRef(new Map<string, number>());
  const counter = useRef(0);
  for (const toast of toasts) {
    if (!seqs.current.has(toast.id)) {
      counter.current += 1;
      seqs.current.set(toast.id, counter.current);
    }
  }
  const visible = toasts.slice(Math.max(toasts.length - max, 0));
  const visibleIds = new Set(visible.map((toast) => toast.id));
  const [ghosts, setGhosts] = useState<Slot[]>([]);
  const previous = useRef<ToastData[]>(visible);

  // A toast that left (dismissed, or pushed out by a fourth) stays for the exit and the fold, then goes.
  useLayoutEffect(() => {
    const now = toasts.slice(Math.max(toasts.length - max, 0));
    const ids = new Set(now.map((toast) => toast.id));
    const gone = previous.current.filter((toast) => !ids.has(toast.id));
    previous.current = now;
    if (gone.length === 0) return;
    if (gone.some((toast) => toast.id === held.current)) {
      held.current = null;
      returnLostFocus();
    }
    setGhosts((current) => [
      ...current.filter((slot) => !ids.has(slot.toast.id)),
      ...gone.map((toast) => ({ seq: seqs.current.get(toast.id) ?? 0, toast, leaving: true })),
    ]);
  }, [toasts, max]);
  useEffect(() => {
    if (ghosts.length === 0) return undefined;
    const timer = setTimeout(() => setGhosts([]), exitMs + foldMs);
    return () => clearTimeout(timer);
  }, [ghosts]);

  const slots: Slot[] = [
    ...visible.map((toast) => ({ seq: seqs.current.get(toast.id) ?? 0, toast, leaving: false })),
    ...ghosts.filter((slot) => !visibleIds.has(slot.toast.id)),
  ].sort((a, b) => a.seq - b.seq);

  const region = (
    <div
      {...rest}
      role="region"
      aria-label={label}
      className={cx('ds-toast-stack', inline && 'ds-toast-stack--inline', className)}
      {...(inline ? {} : { [aboveLayersAttribute]: '' })}
      onMouseDown={(event: MouseEvent<HTMLDivElement>) => {
        onMouseDown?.(event);
        if (!inline) keepLayerFocus(event);
      }}
    >
      {slots.map(({ toast, leaving }) => (
        <div
          key={toast.id}
          className={cx('ds-toast-stack__slot', leaving && 'is-leaving')}
          {...(leaving ? { inert: '' } : {})}
          onFocus={(event: FocusEvent<HTMLDivElement>) => {
            if (inline) return;
            const from = event.relatedTarget;
            // Coming back to the window gives no `from`: the origin stays while a toast holds focus.
            if (!isAboveLayers(from) && (from || held.current === null)) enterAboveLayers(from);
            held.current = toast.id;
          }}
          onBlur={(event: FocusEvent<HTMLDivElement>) => {
            const left = event.target;
            // Read after the commit: a browser also blurs an element that is being removed, and that one is not let go of.
            // A blur that leaves the element focused is the window being deactivated.
            queueMicrotask(() => {
              if (left.isConnected && document.activeElement !== left && !isAboveLayers(document.activeElement)) held.current = null;
            });
          }}
        >
          <div className="ds-toast-stack__fold">
            <Toast
              tone={toast.tone}
              actionLabel={toast.actionLabel}
              onAction={toast.onAction}
              actionIcon={toast.actionIcon}
              onOpen={toast.onOpen}
              openLabel={toast.openLabel}
              duration={leaving ? undefined : toast.duration}
              dismissLabel={toast.tone === 'error' || dismissAll ? dismissLabel : undefined}
              onDismiss={() => onDismiss(toast.id)}
              className={leaving ? 'is-leaving' : undefined}
            >
              {toast.text}
            </Toast>
          </div>
        </div>
      ))}
    </div>
  );
  return portal && !inline ? createPortal(region, document.body) : region;
}

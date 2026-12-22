import { forwardRef, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { HTMLAttributes } from 'react';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { Tooltip } from '../Tooltip/Tooltip';
import { durationMs, spacePx, usePrefersReducedMotion, usePresence } from '../_internal/motion';
import { computeSelectionPosition, layoutSize, showInTopLayer, zoomOf } from '../_internal/position';
import type { AnchorBox } from '../_internal/position';
import { cx, mergeRefs } from '../_internal/refs';

interface SelectionActionBase extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** True while there is a selection to act on (and the pointer is released). */
  open: boolean;
  /** The box of the selection's first line in window pixels (`range.getClientRects()[0]`). The bar is centred over it. */
  anchor: AnchorBox | null;
  /** The box of its last line: the bar goes under it when there is no room above the first. Default `anchor`. */
  endAnchor?: AnchorBox | null;
  /** The element the bar stays inside (the chat column). Default: the window. */
  container?: Element | null;
  /** When set, Escape calls it while the bar is open, and goes no further. The app hides the bar and keeps the selection. */
  onDismiss?: () => void;
}

export type SelectionActionProps = SelectionActionBase &
  (
    | {
        /** The button's text ("Reply"). */
        label: string;
        onReply: () => void;
        /** Drawn in the button's tooltip ("⌘⇧R"). The app binds the keys. */
        shortcut?: string;
        message?: never;
      }
    | {
        /** A sentence in place of the button ("Select text in one message to reply"). */
        message: string;
        label?: never;
        onReply?: never;
        shortcut?: never;
      }
  );

const windowBox = (): AnchorBox => ({ top: 0, left: 0, right: document.documentElement.clientWidth, bottom: document.documentElement.clientHeight });

/**
 * A small floating bar beside a text selection: one Reply button, or a sentence. It never takes focus by itself and a
 * press on it keeps the selection. The app detects the selection and passes its boxes, again on scroll and resize.
 */
export const SelectionAction = forwardRef<HTMLDivElement, SelectionActionProps>(function SelectionAction(
  { open, anchor, endAnchor, container, onDismiss, label, onReply, shortcut, message, className, style, onMouseDown, ...rest },
  ref,
) {
  const reducedMotion = usePrefersReducedMotion();
  const shown = open && anchor !== null;
  const presence = usePresence(shown, durationMs(reducedMotion ? 'frame' : 'fast'));
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [place, setPlace] = useState<{ top: number; left: number; side: 'top' | 'bottom' } | null>(null);
  // One ref function for the life of the bar: a new one on each render would detach and attach the node each time.
  const setRefs = useMemo(() => mergeRefs<HTMLDivElement>(ref, setNode, showInTopLayer), [ref]);
  // The last content and boxes stay for the exit, so the bar does not change while it fades.
  const kept = useRef({ anchor, endAnchor, label, onReply, shortcut, message });
  if (shown) kept.current = { anchor, endAnchor, label, onReply, shortcut, message };
  const view = kept.current;

  const measure = useCallback(() => {
    const { anchor: first, endAnchor: last } = kept.current;
    if (!node || !first) return;
    const zoom = zoomOf(node);
    const result = computeSelectionPosition({
      firstLine: first,
      lastLine: last ?? first,
      size: layoutSize(node),
      bounds: container ? container.getBoundingClientRect() : windowBox(),
      gap: spacePx('8') * zoom,
      margin: spacePx('8') * zoom,
    });
    const next = { top: result.top / zoom, left: result.left / zoom, side: result.side };
    setPlace((current) => (current && current.top === next.top && current.left === next.left && current.side === next.side ? current : next));
  }, [node, container]);

  // Every render: the boxes are new objects whenever the app measures again.
  useLayoutEffect(() => {
    if (shown) measure();
  });
  useEffect(() => {
    if (!shown || !node) return undefined;
    window.addEventListener('resize', measure);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(node);
    if (container) observer?.observe(container);
    return () => {
      window.removeEventListener('resize', measure);
      observer?.disconnect();
    };
  }, [shown, node, container, measure]);

  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  const dismissible = Boolean(onDismiss);
  useEffect(() => {
    if (!shown || !dismissible) return undefined;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      dismiss.current?.();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [shown, dismissible]);

  if (!presence.mounted) return null;
  return (
    <div
      {...rest}
      ref={setRefs}
      className={cx('ds-selection-action', `ds-selection-action--${place?.side ?? 'top'}`, presence.leaving && 'is-leaving', className)}
      style={{ ...style, top: place?.top ?? 0, left: place?.left ?? 0 }}
      // A press must not move focus or drop the selection.
      onMouseDown={(event) => {
        event.preventDefault();
        onMouseDown?.(event);
      }}
      {...(presence.leaving ? { inert: '' } : {})}
    >
      {view.message !== undefined ? (
        <p role="status" className="ds-selection-action__message">
          {view.message}
        </p>
      ) : (
        <Tooltip content={view.label} shortcut={view.shortcut}>
          <Button size="sm" variant="quiet" leadingIcon={<Icon name="reply" size={16} />} onClick={view.onReply}>
            {view.label}
          </Button>
        </Tooltip>
      )}
    </div>
  );
});

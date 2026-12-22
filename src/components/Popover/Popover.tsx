import { cloneElement, useCallback, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent, ReactElement, ReactNode, Ref } from 'react';
import { useOpenState } from '../_internal/controllable';
import { getFocusable } from '../_internal/focus-trap';
import { usePresence } from '../_internal/motion';
import { useAnchoredPosition } from '../_internal/position';
import type { Align, AnchorBox } from '../_internal/position';
import { cx, mergeRefs } from '../_internal/refs';
import { TriggerOverlayContext, useTooltipHold } from '../_internal/tooltip-hold';

export interface PopoverRow {
  /** The fact's name, in muted text. */
  label: string;
  /** The fact's value. */
  value: ReactNode;
}

export interface PopoverProps {
  /** Accessible name of the popover (`aria-label`). */
  label: string;
  /** The visible title. */
  title: string;
  /** Key-value rows: facts only. */
  rows?: PopoverRow[];
  /** Free body, when rows do not fit. Rows come first. */
  children?: ReactNode;
  /** Actions: one or two Buttons. Its first action is quiet (the view's primary is elsewhere). */
  actions?: ReactNode;
  /** The one element that opens the popover. It receives `aria-haspopup="dialog"` and `aria-expanded`. Required unless `inline`. */
  trigger?: ReactElement;
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when it asks to open or close. */
  onOpenChange?: (open: boolean) => void;
  /** Aligns to the trigger's start edge (default) or end edge. It flips to stay inside the window. */
  align?: Align;
  /** Draws the open popover in place, with no trigger and no positioning. For documentation grids. */
  inline?: boolean;
  /** Extra class on the popover surface. */
  className?: string;
}

/**
 * A small non-modal dialog with facts and one or two actions, opened by its trigger. Focus moves to its first
 * control; Escape or a press outside closes it and gives focus back; Tab past the last control closes it.
 */
export function Popover({
  label,
  title,
  rows,
  children,
  actions,
  trigger,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  align = 'start',
  inline = false,
  className,
}: PopoverProps) {
  const panelId = useId();
  const titleId = useId();
  const [open, setOpen] = useOpenState(openProp, defaultOpen, onOpenChange);
  const { mounted, leaving, skipExit } = usePresence(open);
  useTooltipHold(open && !inline);
  const triggerRef = useRef<HTMLElement | null>(null);
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);

  const getAnchor = useCallback((): AnchorBox | null => {
    const rect = triggerRef.current?.getBoundingClientRect();
    return rect ? { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right } : null;
  }, []);
  const position = useAnchoredPosition(mounted && !inline, getAnchor, panel, align);

  // Focus moves to the first control when it opens; the panel itself when it has none.
  useEffect(() => {
    if (inline || !open || !panel) return;
    (getFocusable(panel)[0] ?? panel).focus({ preventScroll: true });
  }, [inline, open, panel]);

  useEffect(() => {
    if (!open || inline) return undefined;
    const onPress = (event: Event) => {
      const target = event.target as Node;
      if (panel?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPress);
    return () => document.removeEventListener('pointerdown', onPress);
  }, [open, inline, panel, setOpen]);

  const closeAndRestore = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (inline) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeAndRestore();
    } else if (event.key === 'Tab' && !event.shiftKey && panel) {
      const items = getFocusable(panel);
      const last = items[items.length - 1];
      if (!last || document.activeElement === last || document.activeElement === panel) {
        // Unmount at once, so the browser's Tab lands on the control after the trigger, not in the closing popover.
        skipExit();
        closeAndRestore();
      }
    }
  };

  const surface = (extra: { style?: React.CSSProperties; side?: string; align?: string; panelRef?: Ref<HTMLDivElement> }) => (
    <div
      ref={extra.panelRef}
      id={panelId}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      style={extra.style}
      data-side={extra.side}
      data-align={extra.align}
      className={cx('ds-overlay-surface', 'ds-popover', inline && 'ds-popover--inline', leaving && 'is-leaving', className)}
      onKeyDown={handleKeyDown}
      {...(leaving ? { inert: '' } : {})}
    >
      <p className="ds-popover__title" id={titleId}>
        {title}
      </p>
      {rows && rows.length > 0 ? (
        <dl className="ds-popover__rows">
          {rows.map((row) => (
            <div key={row.label} className="ds-popover__row">
              <dt className="ds-popover__key">{row.label}</dt>
              <dd className="ds-popover__value">{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {children}
      {actions ? <div className="ds-popover__actions">{actions}</div> : null}
    </div>
  );

  if (inline) return surface({});

  if (!trigger) return null;
  const childProps = trigger.props as { onClick?: (event: MouseEvent<HTMLElement>) => void };
  const triggerEl = cloneElement(trigger as ReactElement<Record<string, unknown>>, {
    ref: mergeRefs(triggerRef, (trigger as unknown as { ref?: Ref<HTMLElement> }).ref),
    'aria-haspopup': 'dialog',
    'aria-expanded': open,
    'aria-controls': open ? panelId : undefined,
    onClick: (event: MouseEvent<HTMLElement>) => {
      childProps.onClick?.(event);
      if (!event.defaultPrevented) setOpen(!open);
    },
  });

  return (
    <>
      <TriggerOverlayContext.Provider value={open}>{triggerEl}</TriggerOverlayContext.Provider>
      {mounted ? surface({ panelRef: setPanel, style: position.style, side: position.side, align: position.align }) : null}
    </>
  );
}

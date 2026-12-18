import { cloneElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent, ReactElement, Ref } from 'react';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { useOpenState } from '../_internal/controllable';
import { spacePx, usePresence } from '../_internal/motion';
import { useAnchoredPosition } from '../_internal/position';
import type { Align, AnchorBox } from '../_internal/position';
import { cx, mergeRefs } from '../_internal/refs';

export interface MenuItemData {
  /** Stable key for the item. */
  id: string;
  /** The label. Use a verb ("Create a new org", "Open chat"). */
  label: string;
  /** A short sentence saying what happens. Makes the item rich. */
  description?: string;
  /** Optional 16 px icon before the label. */
  icon?: IconName;
  /** Danger item: danger text and icon. Put it last, after a separator. */
  danger?: boolean;
  /** Greyed and skipped by Up and Down. It stays in the tree with `aria-disabled`. */
  disabled?: boolean;
  /** Called when the item is chosen. The menu then closes and focus returns to the trigger. */
  onSelect?: () => void;
  /** Extra class. Stories use `is-hover` and `is-focus` to show forced states. */
  className?: string;
}

export interface MenuSeparatorData {
  separator: true;
  id?: string;
}

export type MenuEntry = MenuItemData | MenuSeparatorData;

const isSeparator = (entry: MenuEntry): entry is MenuSeparatorData => 'separator' in entry;

/** Where the menu opens: `below` the trigger (default), or to the `right` of it, top aligned. */
export type MenuPlacement = 'below' | 'right';

/**
 * Places a menu to the right of its anchor, top aligned, `space.8` away, and keeps it `space.8` inside the window.
 * Re-measures when the window resizes or scrolls.
 */
function useRightPosition(open: boolean, getAnchor: () => AnchorBox | null, element: HTMLElement | null) {
  const [style, setStyle] = useState<CSSProperties>({ top: 0, left: 0 });
  const place = useCallback(() => {
    const anchor = getAnchor();
    if (!element || !anchor) return;
    const rect = element.getBoundingClientRect();
    const gap = spacePx('8');
    const top = Math.max(gap, Math.min(anchor.top, window.innerHeight - gap - rect.height));
    const left = Math.min(anchor.right + gap, Math.max(gap, window.innerWidth - gap - rect.width));
    setStyle((prev) => (prev.top === top && prev.left === left ? prev : { top, left }));
  }, [getAnchor, element]);
  useLayoutEffect(() => {
    if (!open) return undefined;
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, place]);
  return style;
}

export interface MenuProps {
  /** Items and separators, in order. */
  items: MenuEntry[];
  /** Accessible name of the menu. */
  label: string;
  /** The one element that opens the menu (a Button or IconButton). It receives `aria-haspopup`, `aria-expanded` and the key handlers. Required unless `inline`. */
  trigger?: ReactElement;
  /**
   * Opens as a context menu instead of a button menu: with the Menu key, Shift+F10 or a right click, at the pointer.
   * The trigger can be any focusable element, such as a rail tile.
   */
  contextMenu?: boolean;
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the menu asks to open or close. */
  onOpenChange?: (open: boolean) => void;
  /** Aligns to the trigger's start edge (default) or its end edge (triggers in the top bar). It flips to stay inside the window. */
  align?: Align;
  /**
   * Where the menu opens. `below` (default) uses `align`; `right` opens to the right of the trigger, top aligned with it,
   * `space.8` away (the org rail add tile).
   */
  placement?: MenuPlacement;
  /** Draws the open menu in place, with no trigger and no positioning. For documentation grids. */
  inline?: boolean;
  /** Extra class on the menu surface. */
  className?: string;
}

const typeAheadReset = 700;

interface PanelProps {
  items: MenuEntry[];
  label: string;
  panelId?: string;
  className?: string;
  panelRef?: Ref<HTMLDivElement>;
  style?: CSSProperties;
  side?: string;
  align?: string;
  leaving?: boolean;
  focusFirst: boolean;
  onSelect: (item: MenuItemData) => void;
  onDismiss: (how: 'escape' | 'tab') => void;
}

function enabledItems(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])'));
}

function MenuList({ items, label, panelId, className, panelRef, style, side, align, leaving, focusFirst, onSelect, onDismiss }: PanelProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const buffer = useRef({ text: '', timer: 0 as unknown as ReturnType<typeof setTimeout> });

  useEffect(() => {
    if (focusFirst && ref.current) enabledItems(ref.current)[0]?.focus({ preventScroll: true });
  }, [focusFirst]);
  useEffect(() => () => clearTimeout(buffer.current.timer), []);

  const move = (list: HTMLElement[], target: number) => list[(target + list.length) % list.length]?.focus();

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const panel = ref.current;
    if (!panel) return;
    const list = enabledItems(panel);
    const index = list.indexOf(document.activeElement as HTMLElement);
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        move(list, index + 1);
        return;
      case 'ArrowUp':
        event.preventDefault();
        move(list, index < 0 ? list.length - 1 : index - 1);
        return;
      case 'Home':
        event.preventDefault();
        list[0]?.focus();
        return;
      case 'End':
        event.preventDefault();
        list[list.length - 1]?.focus();
        return;
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        onDismiss('escape');
        return;
      case 'Tab':
        onDismiss('tab');
        return;
      default:
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && (event.key !== ' ' || buffer.current.text)) {
      event.preventDefault();
      clearTimeout(buffer.current.timer);
      buffer.current.text += event.key.toLowerCase();
      buffer.current.timer = setTimeout(() => (buffer.current.text = ''), typeAheadReset);
      const text = buffer.current.text;
      // One repeated letter cycles through the items that start with it; a longer string narrows the match.
      const start = text.length === 1 ? index + 1 : Math.max(index, 0);
      for (let step = 0; step < list.length; step += 1) {
        const candidate = list[(start + step) % list.length];
        if (candidate?.dataset['label']?.toLowerCase().startsWith(text)) {
          candidate.focus();
          return;
        }
      }
    }
  };

  return (
    <div
      ref={mergeRefs(ref, panelRef)}
      id={panelId}
      role="menu"
      aria-label={label}
      className={className}
      style={style}
      data-side={side}
      data-align={align}
      onKeyDown={handleKeyDown}
      {...(leaving ? { inert: '' } : {})}
    >
      {items.map((entry, position) => {
        if (isSeparator(entry)) return <div key={entry.id ?? `separator-${position}`} role="separator" className="ds-menu__sep" />;
        return (
          <button
            key={entry.id}
            type="button"
            role="menuitem"
            tabIndex={-1}
            aria-disabled={entry.disabled || undefined}
            aria-labelledby={entry.description ? `${panelId}-${entry.id}-label` : undefined}
            aria-describedby={entry.description ? `${panelId}-${entry.id}-desc` : undefined}
            data-label={entry.label}
            className={cx('ds-menu__item', entry.description && 'ds-menu__item--rich', entry.danger && 'ds-menu__item--danger', entry.className)}
            onClick={() => {
              if (!entry.disabled) onSelect(entry);
            }}
          >
            {entry.icon ? <Icon name={entry.icon} size={16} className="ds-menu__icon" /> : null}
            <span className="ds-menu__text">
              <span className="ds-menu__label" id={`${panelId}-${entry.id}-label`}>
                {entry.label}
              </span>
              {entry.description ? (
                <span className="ds-menu__desc" id={`${panelId}-${entry.id}-desc`}>
                  {entry.description}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * A menu of actions opened by a trigger. It opens only on the person's click or key, never on hover. It has no portal:
 * the surface is `position: fixed`, 8 px from the trigger, and flips to stay 8 px inside the window.
 * Do not nest a menu in a menu.
 */
export function Menu({
  items,
  label,
  trigger,
  contextMenu = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  align = 'start',
  placement = 'below',
  inline = false,
  className,
}: MenuProps) {
  const panelId = useId();
  const [open, setOpen] = useOpenState(openProp, defaultOpen, onOpenChange);
  const { mounted, leaving, skipExit } = usePresence(open);
  const triggerRef = useRef<HTMLElement | null>(null);
  const point = useRef<{ x: number; y: number } | null>(null);
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);

  const getAnchor = useCallback((): AnchorBox | null => {
    if (point.current) {
      const { x, y } = point.current;
      return { top: y, bottom: y, left: x, right: x };
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    return rect ? { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right } : null;
  }, []);
  const below = useAnchoredPosition(mounted && !inline && placement === 'below', getAnchor, panel, align);
  const rightStyle = useRightPosition(mounted && !inline && placement === 'right', getAnchor, panel);
  const position = placement === 'right' ? { style: rightStyle, side: 'right' as const, align: 'start' as const } : below;

  // Close on a press outside; the trigger handles its own press.
  useEffect(() => {
    if (!open || inline) return undefined;
    const onPress = (event: Event) => {
      const target = event.target as Node;
      if (panel?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onPress);
    return () => document.removeEventListener('pointerdown', onPress);
  }, [open, inline, panel, setOpen]);

  const closeAndRestore = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const makeList = (extra: Partial<PanelProps>) => (
    <MenuList
      items={items}
      label={label}
      panelId={panelId}
      focusFirst={!inline}
      onSelect={(item) => {
        item.onSelect?.();
        closeAndRestore();
      }}
      // Escape returns focus to the trigger. Tab closes and moves on: focus goes back to the trigger, then the
      // browser's own Tab lands on the next control.
      onDismiss={(how) => {
        if (how === 'tab') skipExit();
        closeAndRestore();
      }}
      className={cx('ds-overlay-surface', 'ds-menu', className)}
      {...extra}
    />
  );

  if (inline) return makeList({ className: cx('ds-overlay-surface', 'ds-menu', 'ds-menu--inline', className), onDismiss: () => undefined, onSelect: (item) => item.onSelect?.() });

  if (!trigger) return null;
  const childProps = trigger.props as {
    onClick?: (event: MouseEvent<HTMLElement>) => void;
    onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
    onContextMenu?: (event: MouseEvent<HTMLElement>) => void;
  };
  const triggerEl = cloneElement(trigger as ReactElement<Record<string, unknown>>, {
    ref: mergeRefs(triggerRef, (trigger as unknown as { ref?: Ref<HTMLElement> }).ref),
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-controls': open ? panelId : undefined,
    onClick: (event: MouseEvent<HTMLElement>) => {
      childProps.onClick?.(event);
      if (event.defaultPrevented || contextMenu) return;
      point.current = null;
      setOpen(!open);
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      childProps.onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (contextMenu ? event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10') : event.key === 'ArrowDown') {
        event.preventDefault();
        point.current = null;
        setOpen(true);
      }
    },
    onContextMenu: (event: MouseEvent<HTMLElement>) => {
      childProps.onContextMenu?.(event);
      if (!contextMenu || event.defaultPrevented) return;
      event.preventDefault();
      point.current = { x: event.clientX, y: event.clientY };
      setOpen(true);
    },
  });

  return (
    <>
      {triggerEl}
      {mounted
        ? makeList({
            panelRef: setPanel,
            style: position.style,
            side: position.side,
            align: position.align,
            leaving,
          })
        : null}
    </>
  );
}

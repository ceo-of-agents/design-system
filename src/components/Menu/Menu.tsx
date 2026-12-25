import { cloneElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, FocusEvent, KeyboardEvent, MouseEvent, ReactElement, Ref } from 'react';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { Spinner } from '../Spinner/Spinner';
import { useOpenState } from '../_internal/controllable';
import { durationMs, spacePx, usePresence } from '../_internal/motion';
import { computeSubmenuPosition, layoutSize, showInTopLayer, useAnchoredPosition, zoomOf } from '../_internal/position';
import type { Align, AnchorBox } from '../_internal/position';
import { cx, mergeRefs } from '../_internal/refs';
import { TriggerOverlayContext, useTooltipHold } from '../_internal/tooltip-hold';

/** `auto` (default): as wide as its content, at least the menu minimum. `sm` is that minimum, `md` the popover width. */
export type MenuWidth = 'auto' | 'sm' | 'md';

export interface MenuSubmenu {
  /** Accessible name of the submenu. */
  label: string;
  /** Its entries. They cannot hold another submenu: one level only. */
  items: MenuEntry[];
  /** Its width. Default `auto`. */
  width?: MenuWidth;
}

export interface MenuItemData {
  /** Stable key for the item. */
  id: string;
  /** The label. Use a verb ("Create a new org", "Open chat"). */
  label: string;
  /** A short sentence saying what happens. Makes the item rich. It wraps to two lines at most. */
  description?: string;
  /** Optional 16 px icon before the label. */
  icon?: IconName;
  /** Danger item: danger text and icon. Put it last, after a separator. */
  danger?: boolean;
  /** Greyed and skipped by Up and Down. It stays in the tree with `aria-disabled`. */
  disabled?: boolean;
  /** Makes it a radio item (`menuitemradio`) with `aria-checked`, and a check at its end when true. With a `description`, its label is strong. */
  checked?: boolean;
  /** Muted words after the label, such as "Org default". Part of the item's name. */
  mark?: string;
  /** Muted value at the end of the row, such as the current choice of a submenu. Part of the item's name. */
  value?: string;
  /** Opens a submenu beside the row. Such a row has no `onSelect`. */
  submenu?: MenuSubmenu;
  /** Takes focus when its menu opens, instead of the checked item or the first one. */
  autoFocus?: boolean;
  /** Choosing it does not close the menu (a retry, for example). */
  keepOpen?: boolean;
  /** Called when the item is chosen. The menu then closes and focus returns to the trigger. */
  onSelect?: () => void;
  /** Extra class. Stories use `is-hover` and `is-focus` to show forced states. */
  className?: string;
}

export interface MenuSeparatorData {
  separator: true;
  id?: string;
}

/** A row that cannot be chosen or focused: a short line about the list ("Loading…"). It describes its menu. */
export interface MenuNoteData {
  note: string;
  id: string;
  /** Draws a small spinner before the text. */
  busy?: boolean;
}

/** Items that belong together, with an accessible name ("Model"). */
export interface MenuGroupData {
  /** The accessible name of the group. It is not drawn. */
  group: string;
  id: string;
  items: MenuItemData[];
}

export type MenuEntry = MenuItemData | MenuSeparatorData | MenuNoteData | MenuGroupData;

const isSeparator = (entry: MenuEntry): entry is MenuSeparatorData => 'separator' in entry;
const isNote = (entry: MenuEntry): entry is MenuNoteData => 'note' in entry;
const isGroup = (entry: MenuEntry): entry is MenuGroupData => 'group' in entry;

const flatten = (entries: MenuEntry[]): MenuItemData[] =>
  entries.flatMap((entry) => (isSeparator(entry) || isNote(entry) ? [] : isGroup(entry) ? entry.items : [entry]));

/**
 * Where the menu opens: `below` the trigger (default) or `above` it, flipping when there is no room, or to the
 * `right` of it, top aligned.
 */
export type MenuPlacement = 'below' | 'above' | 'right';

/**
 * Places a menu to the right of its anchor, top aligned, `space.8` away, and keeps it `space.8` inside the window.
 * Re-measures when the window resizes or scrolls.
 */
function useRightPosition(open: boolean, getAnchor: () => AnchorBox | null, element: HTMLElement | null) {
  const [style, setStyle] = useState<CSSProperties>({ top: 0, left: 0 });
  const place = useCallback(() => {
    const anchor = getAnchor();
    if (!element || !anchor) return;
    const zoom = zoomOf(element);
    const size = layoutSize(element);
    const gap = spacePx('8') * zoom;
    const top = Math.max(gap, Math.min(anchor.top, window.innerHeight - gap - size.height)) / zoom;
    const left = Math.min(anchor.right + gap, Math.max(gap, window.innerWidth - gap - size.width)) / zoom;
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

const findRow = (menu: HTMLElement | null, id: string): HTMLElement | undefined =>
  Array.from(menu?.querySelectorAll<HTMLElement>('[data-item-id]') ?? []).find((row) => row.dataset['itemId'] === id);

/** Keeps a submenu beside its menu and level with its row, after every render and on resize and scroll. */
function useSubmenuPosition(menu: HTMLElement | null, rowId: string | undefined, element: HTMLElement | null) {
  const [state, setState] = useState<{ top: number; left: number; side: 'left' | 'right' }>({ top: 0, left: 0, side: 'right' });
  const place = useCallback(() => {
    const row = rowId === undefined ? undefined : findRow(menu, rowId);
    if (!menu || !element || !row) return;
    const zoom = zoomOf(element);
    const result = computeSubmenuPosition({
      menu: menu.getBoundingClientRect(),
      row: row.getBoundingClientRect(),
      size: layoutSize(element),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      gap: spacePx('4') * zoom,
      margin: spacePx('8') * zoom,
    });
    const next = { top: result.top / zoom, left: result.left / zoom, side: result.side };
    setState((prev) => (prev.top === next.top && prev.left === next.left && prev.side === next.side ? prev : next));
  }, [menu, rowId, element]);
  useLayoutEffect(() => {
    place();
  });
  useEffect(() => {
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [place]);
  return state;
}

export interface MenuProps {
  /** Items, groups, notes and separators, in order. */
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
   * Where the menu opens. `below` (default) and `above` use `align` and flip when there is no room; `right` opens to
   * the right of the trigger, top aligned with it, `space.8` away (the org rail add tile).
   */
  placement?: MenuPlacement;
  /** Width of the menu. Default `auto`. */
  width?: MenuWidth;
  /** Draws the open menu in place, with no trigger and no positioning. For documentation grids. Submenus do not open. */
  inline?: boolean;
  /** Extra class on the menu surface and on its submenu. */
  className?: string;
}

const typeAheadReset = 700;

interface PanelProps {
  items: MenuEntry[];
  label: string;
  panelId: string;
  className?: string;
  panelRef?: Ref<HTMLDivElement>;
  style?: CSSProperties;
  side?: string;
  align?: string;
  leaving?: boolean;
  /** Focus moves to the initial item each time this changes to a number above 0. */
  focusToken: number;
  isSubmenu?: boolean;
  /** The row whose submenu is open, and the id of that submenu. */
  openRow?: string;
  submenuId?: string;
  onSelect: (item: MenuItemData) => void;
  onDismiss: (how: 'escape' | 'back' | 'tab') => void;
  onOpenSubmenu?: (item: MenuItemData) => void;
  onRowEnter?: (item: MenuItemData) => void;
  onRowLeave?: () => void;
  onRowFocus?: (item: MenuItemData) => void;
  onPointerEnter?: () => void;
}

function enabledItems(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])'));
}

/** `autoFocus` first, else the checked item, else the first one. */
function initialItem(panel: HTMLElement): HTMLElement | undefined {
  const list = enabledItems(panel);
  return list.find((item) => item.dataset['initial'] !== undefined) ?? list.find((item) => item.getAttribute('aria-checked') === 'true') ?? list[0];
}

function focusInitial(panel: HTMLElement): void {
  const item = initialItem(panel);
  if (!item) return;
  item.focus({ preventScroll: true });
  // A long list scrolls inside the menu: bring the focused item into its view, without scrolling the page.
  if (panel.scrollHeight > panel.clientHeight) item.scrollIntoView?.({ block: 'nearest' });
}

function MenuList({
  items,
  label,
  panelId,
  className,
  panelRef,
  style,
  side,
  align,
  leaving,
  focusToken,
  isSubmenu,
  openRow,
  submenuId,
  onSelect,
  onDismiss,
  onOpenSubmenu,
  onRowEnter,
  onRowLeave,
  onRowFocus,
  onPointerEnter,
}: PanelProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const buffer = useRef({ text: '', timer: 0 as unknown as ReturnType<typeof setTimeout> });

  useEffect(() => {
    if (focusToken > 0 && ref.current) focusInitial(ref.current);
  }, [focusToken]);
  useEffect(() => () => clearTimeout(buffer.current.timer), []);
  // The focused item can go away while the menu is open (a retry row, a list that finishes loading): keep focus inside.
  useLayoutEffect(() => {
    const last = lastFocus.current;
    if (!last || last.isConnected || !ref.current) return;
    lastFocus.current = null;
    if (!document.activeElement || document.activeElement === document.body) focusInitial(ref.current);
  });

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
      case 'ArrowRight': {
        const row = list[index];
        const item = flatten(items).find((entry) => entry.id === row?.dataset['itemId']);
        if (item?.submenu) {
          event.preventDefault();
          onOpenSubmenu?.(item);
        }
        return;
      }
      case 'ArrowLeft':
        if (isSubmenu) {
          event.preventDefault();
          onDismiss('back');
        }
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

  const renderItem = (entry: MenuItemData) => {
    const radio = entry.checked !== undefined;
    const labelId = `${panelId}-${entry.id}-label`;
    const descId = `${panelId}-${entry.id}-desc`;
    const expanded = entry.submenu ? openRow === entry.id : undefined;
    return (
      <button
        key={entry.id}
        type="button"
        role={radio ? 'menuitemradio' : 'menuitem'}
        tabIndex={-1}
        aria-checked={radio ? entry.checked : undefined}
        aria-disabled={entry.disabled || undefined}
        aria-haspopup={entry.submenu ? 'menu' : undefined}
        aria-expanded={expanded}
        aria-controls={expanded ? submenuId : undefined}
        aria-labelledby={entry.description ? labelId : undefined}
        aria-describedby={entry.description ? descId : undefined}
        data-item-id={entry.id}
        data-label={entry.label}
        data-initial={entry.autoFocus ? '' : undefined}
        className={cx(
          'ds-menu__item',
          entry.description && 'ds-menu__item--rich',
          entry.value && 'ds-menu__item--valued',
          entry.danger && 'ds-menu__item--danger',
          entry.className,
        )}
        onMouseEnter={() => onRowEnter?.(entry)}
        onMouseLeave={() => onRowLeave?.()}
        onFocus={() => onRowFocus?.(entry)}
        onClick={() => {
          if (entry.disabled) return;
          if (entry.submenu) onOpenSubmenu?.(entry);
          else onSelect(entry);
        }}
      >
        {entry.icon ? <Icon name={entry.icon} size={16} className="ds-menu__icon" /> : null}
        <span className="ds-menu__text">
          <span className="ds-menu__label" id={labelId}>
            {entry.label}
            {entry.mark ? <> <span className="ds-menu__mark">{entry.mark}</span></> : null}
          </span>
          {entry.description ? (
            <span className="ds-menu__desc" id={descId}>
              {entry.description}
            </span>
          ) : null}
        </span>
        {entry.value ? <> <span className="ds-menu__value">{entry.value}</span></> : null}
        {radio ? <span className="ds-menu__end">{entry.checked ? <Icon name="check" size={16} /> : null}</span> : null}
        {entry.submenu ? (
          <span className="ds-menu__end">
            <Icon name="chevron-right" size={16} />
          </span>
        ) : null}
      </button>
    );
  };

  const noteIds = items.filter(isNote).map((note) => `${panelId}-${note.id}-note`);

  return (
    <div
      ref={mergeRefs(ref, panelRef)}
      id={panelId}
      role="menu"
      aria-label={label}
      aria-describedby={noteIds.length ? noteIds.join(' ') : undefined}
      className={className}
      style={style}
      data-side={side}
      data-align={align}
      onKeyDown={handleKeyDown}
      onMouseEnter={onPointerEnter}
      onFocus={(event: FocusEvent<HTMLDivElement>) => (lastFocus.current = event.target as HTMLElement)}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) lastFocus.current = null;
      }}
      {...(leaving ? { inert: '' } : {})}
    >
      {items.map((entry, position) => {
        if (isSeparator(entry)) return <div key={entry.id ?? `separator-${position}`} role="separator" className="ds-menu__sep" />;
        if (isNote(entry))
          return (
            <div key={entry.id} id={`${panelId}-${entry.id}-note`} role="presentation" className="ds-menu__note">
              {entry.busy ? <Spinner size={12} className="ds-menu__spinner" /> : null}
              <span>{entry.note}</span>
            </div>
          );
        if (isGroup(entry))
          return (
            <div key={entry.id} role="group" aria-label={entry.group} className="ds-menu__group">
              {entry.items.map(renderItem)}
            </div>
          );
        return renderItem(entry);
      })}
    </div>
  );
}

const surfaceClass = (width: MenuWidth, className?: string) =>
  cx('ds-overlay-surface', 'ds-menu', width !== 'auto' && `ds-menu--${width}`, className);

/**
 * A menu of actions or choices opened by a trigger. It opens only on the person's click or key, never on hover. The
 * surface stays next to its trigger in the DOM and is shown in the top layer (popover API), so no container clips it;
 * it sits 8 px from the trigger and flips to stay 8 px inside the window. A row can open a submenu, at most one level.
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
  width = 'auto',
  inline = false,
  className,
}: MenuProps) {
  const panelId = useId();
  const subId = useId();
  const [open, setOpen] = useOpenState(openProp, defaultOpen, onOpenChange);
  const { mounted, leaving, skipExit } = usePresence(open);
  useTooltipHold(open && !inline);
  const triggerRef = useRef<HTMLElement | null>(null);
  const point = useRef<{ x: number; y: number } | null>(null);
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const [subPanel, setSubPanel] = useState<HTMLDivElement | null>(null);
  // The open submenu: its row, and how many times focus was asked into it (0: opened by hover, focus stays).
  const [sub, setSub] = useState<{ id: string; focus: number } | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearHover = useCallback(() => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  }, []);
  useEffect(() => clearHover, [clearHover]);
  useEffect(() => {
    if (mounted) return;
    clearHover();
    setSub(null);
  }, [mounted, clearHover]);

  const getAnchor = useCallback((): AnchorBox | null => {
    if (point.current) {
      const { x, y } = point.current;
      return { top: y, bottom: y, left: x, right: x };
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    return rect ? { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right } : null;
  }, []);
  const vertical = useAnchoredPosition(mounted && !inline && placement !== 'right', getAnchor, panel, align, placement === 'above' ? 'top' : 'bottom');
  const rightStyle = useRightPosition(mounted && !inline && placement === 'right', getAnchor, panel);
  const position = placement === 'right' ? { style: rightStyle, side: 'right' as const, align: 'start' as const } : vertical;

  const subItem = sub ? flatten(items).find((item) => item.id === sub.id && item.submenu && !item.disabled) : undefined;
  const subPosition = useSubmenuPosition(panel, subItem?.id, subPanel);

  // Close on a press outside; the trigger handles its own press.
  useEffect(() => {
    if (!open || inline) return undefined;
    const onPress = (event: Event) => {
      const target = event.target as Node;
      if (panel?.contains(target) || subPanel?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onPress);
    return () => document.removeEventListener('pointerdown', onPress);
  }, [open, inline, panel, subPanel, setOpen]);

  const closeAndRestore = () => {
    clearHover();
    setOpen(false);
    triggerRef.current?.focus();
  };

  const select = (item: MenuItemData) => {
    item.onSelect?.();
    if (!item.keepOpen) closeAndRestore();
  };

  // Escape returns focus to the trigger. Tab closes and moves on: focus goes back to the trigger, then the browser's
  // own Tab lands on the next control.
  const dismissAll = (how: 'escape' | 'back' | 'tab') => {
    if (how === 'tab') skipExit();
    closeAndRestore();
  };

  if (inline)
    return (
      <MenuList
        items={items}
        label={label}
        panelId={panelId}
        focusToken={0}
        onSelect={(item) => item.onSelect?.()}
        onDismiss={() => undefined}
        className={cx(surfaceClass(width, className), 'ds-menu--inline')}
      />
    );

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
      <TriggerOverlayContext.Provider value={open}>{triggerEl}</TriggerOverlayContext.Provider>
      {mounted ? (
        <MenuList
          items={items}
          label={label}
          panelId={panelId}
          panelRef={mergeRefs<HTMLDivElement>(showInTopLayer, setPanel)}
          style={position.style}
          side={position.side}
          align={position.align}
          leaving={leaving}
          focusToken={1}
          openRow={subItem?.id}
          submenuId={subId}
          className={surfaceClass(width, className)}
          onSelect={select}
          onDismiss={dismissAll}
          onOpenSubmenu={(item) => {
            clearHover();
            setSub((previous) => ({ id: item.id, focus: previous?.id === item.id ? previous.focus + 1 : 1 }));
          }}
          // With a mouse the submenu opens, and closes for another row, after the tooltip delay, so a pointer on its
          // way into the submenu can cross other rows.
          onRowEnter={(item) => {
            clearHover();
            const next = item.submenu && !item.disabled ? { id: item.id, focus: 0 } : null;
            if ((sub?.id ?? null) === (next?.id ?? null)) return;
            hoverTimer.current = setTimeout(() => {
              // Focus must not be lost with a submenu that closes under it.
              if (subPanel?.contains(document.activeElement)) findRow(panel, item.id)?.focus({ preventScroll: true });
              setSub(next);
            }, durationMs('base'));
          }}
          onRowLeave={clearHover}
          onRowFocus={(item) => {
            if (sub && item.id !== sub.id) setSub(null);
          }}
        />
      ) : null}
      {mounted && subItem?.submenu ? (
        <MenuList
          key={subItem.id}
          isSubmenu
          items={subItem.submenu.items}
          label={subItem.submenu.label}
          panelId={subId}
          panelRef={mergeRefs<HTMLDivElement>(showInTopLayer, setSubPanel)}
          style={{ top: subPosition.top, left: subPosition.left }}
          side={subPosition.side}
          align="start"
          leaving={leaving}
          focusToken={sub?.focus ?? 0}
          className={surfaceClass(subItem.submenu.width ?? 'auto', cx('ds-menu--sub', className))}
          onPointerEnter={clearHover}
          onSelect={select}
          onDismiss={(how) => {
            if (how === 'tab') {
              dismissAll(how);
              return;
            }
            clearHover();
            findRow(panel, subItem.id)?.focus({ preventScroll: true });
            setSub(null);
          }}
        />
      ) : null}
    </>
  );
}

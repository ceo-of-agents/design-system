import { createContext, forwardRef, useCallback, useContext, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Dot } from '../Badge/Badge';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx } from '../_internal/refs';
import { rovingTarget } from '../_internal/roving';

export type TabsVariant = 'conversation' | 'underline' | 'list';

interface TabsContext {
  variant: TabsVariant;
  value: string | undefined;
  select: (value: string) => void;
  base: string;
}

const Context = createContext<TabsContext | null>(null);

function useTabs(part: string): TabsContext {
  const ctx = useContext(Context);
  if (!ctx) throw new Error(`${part} must be used inside Tabs`);
  return ctx;
}

export interface TabsProps {
  /** `conversation` is the capsule chat tab, `underline` the two or three way switch above a panel, `list` the vertical list of Settings. */
  variant?: TabsVariant;
  /** Controlled selected tab. */
  value?: string;
  /** Initial selected tab when not controlled. */
  defaultValue?: string;
  /** Called with the value of the tab that was selected (by click, arrows, Home or End). */
  onValueChange?: (value: string) => void;
  /** A `TabList` and its `TabPanel`s. `Tabs` draws no element of its own. */
  children: ReactNode;
}

/** State for a set of tabs: which one is selected, and the ids that tie each tab to its panel. */
export function Tabs({ variant = 'conversation', value, defaultValue, onValueChange, children }: TabsProps) {
  const base = useId();
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const select = useCallback(
    (next: string) => {
      setInner(next);
      onValueChange?.(next);
    },
    [onValueChange],
  );
  return <Context.Provider value={{ variant, value: current, select, base }}>{children}</Context.Provider>;
}

export type TabListProps = Omit<HTMLAttributes<HTMLDivElement>, 'role' | 'children'> & {
  /** The tabs. Name the list with `aria-label` or `aria-labelledby`. */
  children: ReactNode;
};

/**
 * The `role="tablist"`. The selected tab is the one tab stop. Left and Right (Up and Down for the `list` variant),
 * Home and End move focus and select (automatic activation); disabled tabs are skipped.
 */
export const TabList = forwardRef<HTMLDivElement, TabListProps>(function TabList({ className, onKeyDown, children, ...rest }, ref) {
  const { variant, select } = useTabs('TabList');
  const list = useRef<HTMLDivElement | null>(null);
  const fallback = useRef<HTMLElement | null>(null);
  // With nothing selected no tab would be a tab stop: the first enabled tab takes it until a selection exists.
  useLayoutEffect(() => {
    if (fallback.current?.isConnected && fallback.current.getAttribute('aria-selected') !== 'true') fallback.current.tabIndex = -1;
    fallback.current = null;
    const tabs = [...(list.current?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])];
    if (tabs.some((tab) => tab.tabIndex === 0)) return;
    const first = tabs.find((tab) => !(tab as HTMLButtonElement).disabled);
    if (first) {
      first.tabIndex = 0;
      fallback.current = first;
    }
  });
  const vertical = variant === 'list';

  // List variant: the selected background slides to the new tab. A single indicator is placed under the selected tab;
  // `data-slide` says it is measured ("on") and then that it may animate ("ready", one frame later, so first paint never slides).
  // The conversation tab has no indicator: the tab's own wrap carries the fill, so it always wraps label and close button.
  const indicator = useRef<HTMLSpanElement | null>(null);
  const slides = variant === 'list';
  useLayoutEffect(() => {
    const listEl = list.current;
    const mark = indicator.current;
    if (!slides || !listEl || !mark) return undefined;
    const place = () => {
      const selected = listEl.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
      const target = selected?.closest<HTMLElement>('.ds-tab-wrap') ?? selected;
      if (!target) {
        listEl.removeAttribute('data-slide');
        return;
      }
      mark.style.setProperty('--_x', `${target.offsetLeft}px`);
      mark.style.setProperty('--_y', `${target.offsetTop}px`);
      mark.style.setProperty('--_w', `${target.offsetWidth}px`);
      mark.style.setProperty('--_h', `${target.offsetHeight}px`);
      if (!listEl.hasAttribute('data-slide')) listEl.setAttribute('data-slide', 'on');
    };
    place();
    const frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => {
      if (listEl.hasAttribute('data-slide')) listEl.setAttribute('data-slide', 'ready');
    }) : undefined;
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : undefined;
    observer?.observe(listEl);
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  });
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const origin = (event.target as HTMLElement).closest<HTMLElement>('[role="tab"]');
    if (!origin) return;
    const tabs = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]:not(:disabled)')];
    const target = rovingTarget(
      tabs,
      origin,
      event.key,
      vertical ? ['ArrowUp'] : ['ArrowLeft'],
      vertical ? ['ArrowDown'] : ['ArrowRight'],
    );
    if (!target) return;
    event.preventDefault();
    target.focus();
    const next = target.dataset['value'];
    if (next !== undefined) select(next);
  };
  return (
    <div
      {...rest}
      ref={(node) => {
        list.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      role="tablist"
      aria-orientation={vertical ? 'vertical' : undefined}
      onKeyDown={handleKeyDown}
      className={cx('ds-tabs', `ds-tabs--${variant}`, className)}
    >
      {slides ? <span ref={indicator} aria-hidden="true" className="ds-tabs__indicator" /> : null}
      {children}
    </div>
  );
});

export interface TabProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'role' | 'value' | 'children'> {
  /** Ties the tab to its `TabPanel`. */
  value: string;
  /** The label. A conversation label reads "{name} ({role})". It truncates with an ellipsis. */
  children: ReactNode;
  /** Conversation tab only: an agent is working in this chat. Draws the teal Dot before the label. */
  busy?: boolean;
  /** Accessible name of the busy Dot (for example "Working"). Pass it with `busy`. */
  busyLabel?: string;
  /** Conversation tab only: replaces the busy Dot in the same slot (for example a Spinner), with the same gap to the label. */
  leading?: ReactNode;
  /** Conversation tab only: draws the close Icon button xs after the label. It is a tab stop only on the selected tab. */
  onClose?: () => void;
  /** Accessible name of the close button (for example "Close Nora (Engineering)"). Pass it with `onClose`. */
  closeLabel?: string;
  /** Full name shown in a Tooltip, for a label that may truncate. */
  tooltip?: string;
}

/** One tab. Selection shows as fill and weight (or bar and weight), never colour alone. */
export const Tab = forwardRef<HTMLButtonElement, TabProps>(function Tab(
  { value, busy = false, busyLabel, leading, onClose, closeLabel, tooltip, className, onClick, type = 'button', children, ...rest },
  ref,
) {
  const { variant, value: selectedValue, select, base } = useTabs('Tab');
  const selected = selectedValue === value;
  const conversation = variant === 'conversation';
  const button = (
    <button
      {...rest}
      ref={ref}
      type={type}
      role="tab"
      id={`${base}-tab-${value}`}
      data-value={value}
      aria-selected={selected}
      aria-controls={`${base}-panel-${value}`}
      tabIndex={selected ? 0 : -1}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) select(value);
      }}
      className={cx('ds-tab', `ds-tab--${variant}`, conversation && onClose && 'ds-tab--closable', className)}
    >
      {conversation && leading ? leading : null}
      {conversation && busy && !leading ? <Dot size="sm" live label={busyLabel} /> : null}
      <span className="ds-tab__label">{children}</span>
    </button>
  );
  const trigger = tooltip ? <Tooltip content={tooltip}>{button}</Tooltip> : button;
  if (!conversation) return trigger;
  return (
    <div className={cx('ds-tab-wrap', selected && 'is-selected')}>
      {trigger}
      {onClose ? (
        <IconButton size="xs" label={closeLabel ?? ''} tabIndex={selected ? 0 : -1} className="ds-tab__close" onClick={onClose}>
          <Icon name="close" size={12} />
        </IconButton>
      ) : null}
    </div>
  );
});

export interface TabPanelProps extends Omit<HTMLAttributes<HTMLDivElement>, 'role'> {
  /** The `value` of the tab that shows this panel. */
  value: string;
}

/** What ties an element to the tab of `value`. Internal: for a panel that must stay the same element with no tabs. */
export function useTabPanelProps(value: string) {
  const { value: selectedValue, base } = useTabs('TabPanel');
  return {
    role: 'tabpanel' as const,
    id: `${base}-panel-${value}`,
    'aria-labelledby': `${base}-tab-${value}`,
    hidden: selectedValue !== value,
    tabIndex: 0,
  };
}

/** The `role="tabpanel"` of one tab. Panels that are not selected stay in the document and are `hidden`. */
export const TabPanel = forwardRef<HTMLDivElement, TabPanelProps>(function TabPanel({ value, className, ...rest }, ref) {
  const { value: selectedValue, base } = useTabs('TabPanel');
  return (
    <div
      {...rest}
      ref={ref}
      role="tabpanel"
      id={`${base}-panel-${value}`}
      aria-labelledby={`${base}-tab-${value}`}
      hidden={selectedValue !== value}
      tabIndex={0}
      className={cx('ds-tab-panel', className)}
    />
  );
});

import { useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { cx } from '../_internal/refs';

/** Cells drawn first and added each time the grid is scrolled near its end or a key runs past it: keeps a set of thousands usable. */
export const ICON_CHUNK = 160;
const FALLBACK_COLUMNS = 8;

export interface IconGridProps {
  names: readonly string[];
  selected: string | undefined;
  onSelect: (name: string) => void;
  renderIcon: (name: string) => ReactNode;
  label: string;
  scroll?: boolean;
  chunk?: number;
}

/**
 * A radio group of icon cells with a roving tab stop. Arrow keys move by one and by a row, Home and End jump to the first and the
 * last icon, and the icon that takes focus is picked. Only the first `chunk` cells exist; more are added on scroll or when a key
 * moves past the last drawn cell.
 */
export function IconGrid({ names, selected, onSelect, renderIcon, label, scroll = false, chunk = ICON_CHUNK }: IconGridProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(chunk);
  const [active, setActive] = useState(() => {
    const at = selected ? names.indexOf(selected) : 0;
    return at > 0 && at < chunk ? at : 0;
  });
  const focusAfter = useRef(false);
  const count = Math.min(shown, names.length);

  useLayoutEffect(() => {
    if (!focusAfter.current) return;
    focusAfter.current = false;
    ref.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.focus();
  });

  const columns = (): number => {
    const cells = Array.from(ref.current?.children ?? []) as HTMLElement[];
    if (cells.length < 2) return FALLBACK_COLUMNS;
    const row = cells.filter((cell) => cell.offsetTop === cells[0]!.offsetTop).length;
    return row === cells.length ? Math.min(row, FALLBACK_COLUMNS) : row;
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const cols = columns();
    const step: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols };
    let next: number | null = null;
    if (event.key in step) next = Math.min(names.length - 1, Math.max(0, active + step[event.key]!));
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = names.length - 1;
    if (next === null) return;
    event.preventDefault();
    if (next >= shown) setShown(Math.min(names.length, next + chunk));
    focusAfter.current = true;
    setActive(next);
    onSelect(names[next]!);
  };

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label}
      className={cx('ds-look__cells', scroll && 'is-scroll')}
      onKeyDown={onKeyDown}
      onScroll={(event) => {
        const el = event.currentTarget;
        if (count < names.length && el.scrollTop + el.clientHeight >= el.scrollHeight - el.clientHeight / 2) setShown((n) => Math.min(names.length, n + chunk));
      }}
    >
      {names.slice(0, count).map((name, index) => (
        <button
          key={name}
          type="button"
          role="radio"
          aria-checked={name === selected}
          aria-label={name}
          title={name}
          data-idx={index}
          tabIndex={index === active ? 0 : -1}
          className="ds-look__cell"
          onClick={() => {
            setActive(index);
            onSelect(name);
          }}
        >
          {renderIcon(name)}
        </button>
      ))}
    </div>
  );
}

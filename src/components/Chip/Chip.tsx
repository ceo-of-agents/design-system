import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { IconButton } from '../IconButton/IconButton';
import { cx } from '../_internal/refs';

export type ChipTone = 'neutral' | 'outline' | 'success' | 'warning' | 'danger';

export interface ChipProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /**
   * `neutral` labels a kind or a status; `outline` is a hint such as a recommendation. `warning` marks high urgency;
   * `success`, `warning` and `danger` mark a status. Red, amber and green appear only here, inside status parts.
   */
  tone?: ChipTone;
  /** Optional 12 px icon before the text. Pair status tones with an icon or clear words: colour alone never says it. */
  icon?: IconName;
  /** 20 px high with caption type, for worker names inside an org node. */
  compact?: boolean;
  /** The chip text, in sentence case. */
  children: ReactNode;
}

/** A small capsule label in sentence case. Not interactive: see `FileChip` and `FilterChip`. */
export const Chip = forwardRef<HTMLSpanElement, ChipProps>(function Chip(
  { tone = 'neutral', icon, compact = false, className, children, ...rest },
  ref,
) {
  return (
    <span {...rest} ref={ref} className={cx('ds-chip', `ds-chip--${tone}`, compact && 'ds-chip--compact', className)}>
      {icon ? <Icon name={icon} size={12} className="ds-chip__icon" /> : null}
      {children}
    </span>
  );
});

export interface FileChipProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The file name shown in the chip. Also the group's accessible name. */
  name: string;
  /** Accessible name of the remove button (for example "Remove report.pdf"). Required with `onRemove`. */
  removeLabel?: string;
  /** When set, the chip is removable: the remove button, and Backspace or Delete while the chip is focused, call it. */
  onRemove?: () => void;
  /** Icon before the name. Default `attach`. */
  icon?: IconName;
  /** When set, the name is a button that opens the file. */
  onOpen?: () => void;
}

/** An attached file. Focusable when removable, so Backspace or Delete removes it from the keyboard. */
export const FileChip = forwardRef<HTMLSpanElement, FileChipProps>(function FileChip(
  { name, removeLabel, onRemove, onOpen, icon = 'attach', className, onKeyDown, ...rest },
  ref,
) {
  const removable = Boolean(onRemove);
  const handleKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !onRemove) return;
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      onRemove();
    }
  };
  return (
    <span
      {...rest}
      ref={ref}
      role="group"
      aria-label={name}
      tabIndex={removable ? 0 : undefined}
      onKeyDown={handleKeyDown}
      className={cx('ds-chip', 'ds-chip--file', removable && 'ds-chip--removable', className)}
    >
      <Icon name={icon} size={12} />
      {onOpen ? (
        <button type="button" className="ds-chip__text ds-chip__open" onClick={onOpen}>
          {name}
        </button>
      ) : (
        <span className="ds-chip__text">{name}</span>
      )}
      {removable ? (
        <IconButton label={removeLabel ?? name} size="xs" tabIndex={-1} className="ds-chip__remove" onClick={onRemove}>
          <Icon name="close" size={12} />
        </IconButton>
      ) : null}
    </span>
  );
});

export interface FilterChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed' | 'children'> {
  /** On or off. Sets `aria-pressed`. On adds a check mark and a heavier weight, so it is not shown by colour. */
  pressed: boolean;
  /** Called with the next value when the chip is activated. */
  onPressedChange?: (pressed: boolean) => void;
  /** The filter name, in sentence case. */
  children: ReactNode;
}

/** A toggle that narrows a list. */
export const FilterChip = forwardRef<HTMLButtonElement, FilterChipProps>(function FilterChip(
  { pressed, onPressedChange, type = 'button', className, onClick, children, ...rest },
  ref,
) {
  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      aria-pressed={pressed}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onPressedChange?.(!pressed);
      }}
      className={cx('ds-chip', 'ds-chip--filter', className)}
    >
      {pressed ? <Icon name="check" size={12} /> : null}
      {children}
    </button>
  );
});

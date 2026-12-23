import { createContext, forwardRef, useCallback, useContext, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { Chip } from '../Chip/Chip';
import { TextInput } from '../TextInput/TextInput';
import type { TextInputProps } from '../TextInput/TextInput';
import { CheckMark } from '../Checkbox/Checkbox';
import { cx, mergeRefs } from '../_internal/refs';
import { rovingTarget } from '../_internal/roving';

interface GroupContext {
  mode: 'single' | 'multiple';
  selected: readonly string[];
  toggle: (value: string) => void;
  tabStop: string | undefined;
}

const Context = createContext<GroupContext | null>(null);

export type OptionGroupProps = Omit<HTMLAttributes<HTMLDivElement>, 'role' | 'defaultValue' | 'onChange'> & {
  /** `single` (default) is a radio group: one row is selected. `multiple` is a group of checkboxes ("Pick one or more"). */
  mode?: 'single' | 'multiple';
  /** Single: the selected value (controlled). */
  value?: string;
  /** Single: the initial value when not controlled. */
  defaultValue?: string;
  /** Single: called with the value that was selected. */
  onValueChange?: (value: string) => void;
  /** Multiple: the selected values (controlled). */
  values?: string[];
  /** Multiple: the initial values when not controlled. */
  defaultValues?: string[];
  /** Multiple: called with all selected values. */
  onValuesChange?: (values: string[]) => void;
  /** Single only: arrows move and select with Up and Down alone, so Left and Right stay free to move between items (the focus view). */
  verticalKeysOnly?: boolean;
  /** The option rows. Name the group with `aria-label` ("Pick one") or `aria-labelledby`. */
  children: ReactNode;
};

/**
 * A group of option rows. Single choice is a `radiogroup` with a roving tabindex: the selected row is the one tab stop,
 * arrows move and select, Space selects, Tab leaves. Multiple choice is a `group` of checkbox rows: each row is a tab stop and Space toggles.
 */
export const OptionGroup = forwardRef<HTMLDivElement, OptionGroupProps>(function OptionGroup(
  {
    mode = 'single',
    value,
    defaultValue,
    onValueChange,
    values,
    defaultValues,
    onValuesChange,
    verticalKeysOnly = false,
    className,
    onKeyDown,
    children,
    ...rest
  },
  ref,
) {
  const [innerValue, setInnerValue] = useState(defaultValue);
  const [innerValues, setInnerValues] = useState<string[]>(defaultValues ?? []);
  const selected = mode === 'single' ? ((value ?? innerValue) !== undefined ? [(value ?? innerValue) as string] : []) : (values ?? innerValues);
  const toggle = useCallback(
    (next: string) => {
      if (mode === 'single') {
        setInnerValue(next);
        onValueChange?.(next);
      } else {
        const current = values ?? innerValues;
        const updated = current.includes(next) ? current.filter((v) => v !== next) : [...current, next];
        setInnerValues(updated);
        onValuesChange?.(updated);
      }
    },
    [mode, onValueChange, onValuesChange, values, innerValues],
  );

  const node = useRef<HTMLDivElement | null>(null);
  const [tabStop, setTabStop] = useState<string | undefined>(undefined);
  useLayoutEffect(() => {
    const first = node.current?.querySelector<HTMLElement>('[role="radio"]:not(:disabled)');
    setTabStop(first?.dataset['value']);
  }, [children]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || mode !== 'single') return;
    const origin = (event.target as HTMLElement).closest<HTMLElement>('[role="radio"]');
    if (!origin || event.key === 'Home' || event.key === 'End') return;
    const rows = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]:not(:disabled)')];
    const target = rovingTarget(
      rows,
      origin,
      event.key,
      verticalKeysOnly ? ['ArrowUp'] : ['ArrowUp', 'ArrowLeft'],
      verticalKeysOnly ? ['ArrowDown'] : ['ArrowDown', 'ArrowRight'],
    );
    if (!target) return;
    event.preventDefault();
    target.focus();
    const next = target.dataset['value'];
    if (next !== undefined) toggle(next);
  };

  return (
    <Context.Provider value={{ mode, selected, toggle, tabStop }}>
      <div
        {...rest}
        ref={mergeRefs(ref, node)}
        role={mode === 'single' ? 'radiogroup' : 'group'}
        onKeyDown={handleKeyDown}
        className={cx('ds-option-group', className)}
      >
        {children}
      </div>
    </Context.Provider>
  );
});

export interface OptionRowProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'role' | 'value' | 'children' | 'aria-checked'> {
  /** The value this row selects. */
  value: string;
  /** The option itself, in sentence case. */
  label: ReactNode;
  /** One sentence with the consequence. It describes the row (`aria-describedby`). */
  description?: ReactNode;
  /** A letter ("A", "B") for the mark slot, as in decision options. Without it the mark is a Radio or Checkbox mark, by the group's mode. */
  letter?: string;
  /** The text of the outline Chip that marks the recommended row (for example "Recommended"). It is part of the row's name. Mark at most one row. */
  recommended?: string;
  /** Makes this the "Other" row: when it is selected, a small Text input appears under the row. Pass the input's props, including its `aria-label`. */
  otherInput?: Omit<TextInputProps, 'size' | 'variant'>;
  plain?: false;
}

/** A row that is just a button: no mark, no selection, no group needed. For a list of examples to start from. */
export interface OptionRowPlainProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'role' | 'value' | 'children' | 'aria-checked'> {
  plain: true;
  /** The option itself, in sentence case. */
  label: ReactNode;
  /** One sentence with the consequence. It describes the row (`aria-describedby`). */
  description?: ReactNode;
}

/** One option: a mark, a label, an optional "Recommended" chip and description. Selected shows as a 2 px ink ring and a heavier label, never a tint. With `plain` it is a button with no mark, usable outside an `OptionGroup`. */
export const OptionRow = forwardRef<HTMLButtonElement, OptionRowProps | OptionRowPlainProps>(function OptionRow(props, ref) {
  const ctx = useContext(Context);
  const base = useId();
  if (props.plain) {
    const { label, description, className, type = 'button', ...rest } = props;
    delete (rest as { plain?: boolean }).plain;
    return (
      <div className="ds-option-item">
        <button
          {...rest}
          ref={ref}
          type={type}
          aria-labelledby={`${base}-label`}
          aria-describedby={description ? `${base}-desc` : undefined}
          className={cx('ds-option', 'ds-option--plain', className)}
        >
          <span className="ds-option__body">
            <span id={`${base}-label`} className="ds-option__label">
              {label}
            </span>
            {description ? (
              <span id={`${base}-desc`} className="ds-option__desc">
                {description}
              </span>
            ) : null}
          </span>
        </button>
      </div>
    );
  }
  const { value, label, description, letter, recommended, otherInput, className, onClick, type = 'button', disabled, ...rest } = props;
  delete (rest as { plain?: boolean }).plain;
  if (!ctx) throw new Error('OptionRow must be used inside OptionGroup');
  const labelId = `${base}-label`;
  const chipId = `${base}-chip`;
  const descId = `${base}-desc`;
  const single = ctx.mode === 'single';
  const checked = ctx.selected.includes(value);
  const tabIndex = single ? (ctx.selected.length > 0 ? (checked ? 0 : -1) : ctx.tabStop === value ? 0 : -1) : 0;
  const mark = letter ? (
    <span className="ds-option__letter">{letter}</span>
  ) : single ? (
    <span className={cx('ds-radio', checked && 'is-on')}>
      <span className="ds-radio__dot" />
    </span>
  ) : (
    <span className={cx('ds-checkbox', checked && 'is-on')}>
      <span className="ds-checkbox__box">
        <CheckMark />
      </span>
    </span>
  );
  return (
    <div className="ds-option-item">
      <button
        {...rest}
        ref={ref}
        type={type}
        role={single ? 'radio' : 'checkbox'}
        aria-checked={checked}
        aria-labelledby={recommended ? `${labelId} ${chipId}` : labelId}
        aria-describedby={description ? descId : undefined}
        data-value={value}
        disabled={disabled}
        tabIndex={tabIndex}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) ctx.toggle(value);
        }}
        className={cx('ds-option', checked && 'is-selected', className)}
      >
        <span className="ds-option__mark" aria-hidden="true">
          {mark}
        </span>
        <span className="ds-option__body">
          <span className="ds-option__head">
            <span id={labelId} className="ds-option__label">
              {label}
            </span>
            {recommended ? (
              <Chip id={chipId} tone="outline">
                {recommended}
              </Chip>
            ) : null}
          </span>
          {description ? (
            <span id={descId} className="ds-option__desc">
              {description}
            </span>
          ) : null}
        </span>
      </button>
      {otherInput && checked ? (
        <div className="ds-option__other">
          <TextInput {...otherInput} size="sm" />
        </div>
      ) : null}
    </div>
  );
});

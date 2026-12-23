import { forwardRef, useId } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Checkbox } from '../Checkbox/Checkbox';
import { Icon } from '../Icon/Icon';
import { StatusMark } from '../StatusMark/StatusMark';
import type { StatusTone } from '../StatusMark/StatusMark';
import { OutLink } from '../_internal/out-link';
import type { OutLinkData } from '../_internal/out-link';
import { cx } from '../_internal/refs';

export type FactAction = Pick<OutLinkData, 'label' | 'accessibleName' | 'onClick'>;

/** One line of a row that lists several things, such as one connector. */
export interface FactLine {
  id: string;
  text: string;
  /** The state, in words ("Ready"). */
  state?: string;
  /** Draws the state word with its mark. Leave it out for a plain muted word. */
  stateTone?: StatusTone;
  /** The one fix for this line ("Connect"). */
  action?: FactAction;
  /** Makes the line a checkbox, labelled by `text`. */
  checkbox?: { checked: boolean; onChange?: (checked: boolean) => void; disabled?: boolean };
}

export interface Fact {
  id: string;
  /** The row's name ("Runs on"). */
  label: string;
  /** The value. A list of strings is drawn one under the other. */
  value?: ReactNode | readonly string[];
  /** Makes a change of `value` a polite status, so it is read after a switch. */
  live?: boolean;
  lines?: FactLine[];
  /** The difference form: what is there now and what replaces it. */
  change?: { nowLabel: string; now: ReactNode; newLabel: string; next: ReactNode };
  /** A muted line under the value. */
  detail?: ReactNode;
  /** A line with the warning mark. */
  warning?: ReactNode;
  /** A link button under the value ("Change"). */
  action?: FactAction;
}

export interface FactListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  /** The group's heading. A titled group also has a rule above it. */
  title?: string;
  /** Heading level of `title`. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  items: Fact[];
  /** Lines under the rows, in the given order. */
  notes?: ReactNode[];
}

const isStringList = (value: unknown): value is readonly string[] =>
  Array.isArray(value) && value.length > 0 && value.every((entry) => typeof entry === 'string');

function Line({ line }: { line: FactLine }) {
  return (
    <li className="ds-fact-list__line">
      {line.checkbox ? (
        <Checkbox
          label={line.text}
          checked={line.checkbox.checked}
          disabled={line.checkbox.disabled}
          onChange={(event) => line.checkbox?.onChange?.(event.target.checked)}
        />
      ) : (
        <span>{line.text}</span>
      )}
      {line.state ? (
        line.stateTone ? (
          <StatusMark tone={line.stateTone}>{line.state}</StatusMark>
        ) : (
          <span className="ds-fact-list__state">{line.state}</span>
        )
      ) : null}
      {line.action ? <OutLink {...line.action} /> : null}
    </li>
  );
}

function Value({ item }: { item: Fact }) {
  const { value, lines, change, detail, warning, action } = item;
  return (
    <>
      {isStringList(value) ? (
        <ul className="ds-fact-list__lines">
          {value.map((entry, index) => (
            <li key={index}>{entry}</li>
          ))}
        </ul>
      ) : item.live ? (
        <div role="status">{value as ReactNode}</div>
      ) : value !== undefined && value !== null ? (
        <div>{value as ReactNode}</div>
      ) : null}
      {lines && lines.length > 0 ? (
        <ul className="ds-fact-list__lines">
          {lines.map((line) => (
            <Line key={line.id} line={line} />
          ))}
        </ul>
      ) : null}
      {change ? (
        <dl className="ds-fact-list__change">
          <div>
            <dt>{change.nowLabel}</dt>
            <dd>{change.now}</dd>
          </div>
          <div>
            <dt>{change.newLabel}</dt>
            <dd>{change.next}</dd>
          </div>
        </dl>
      ) : null}
      {detail ? <div className="ds-fact-list__detail">{detail}</div> : null}
      {warning ? (
        <div className="ds-fact-list__warning">
          <Icon name="alert" size={12} />
          <span>{warning}</span>
        </div>
      ) : null}
      {action ? <OutLink {...action} /> : null}
    </>
  );
}

/**
 * Rows of label and value in a description list, with an optional group heading above and notes under them. The label
 * column stacks over the value when the list itself is narrow. With no rows and no notes it draws nothing.
 */
export const FactList = forwardRef<HTMLDivElement, FactListProps>(function FactList(
  { title, headingLevel = 3, items, notes, className, ...rest },
  ref,
) {
  const titleId = useId();
  const Heading = `h${headingLevel}` as const;
  const shownNotes = (notes ?? []).filter(Boolean);
  if (items.length === 0 && shownNotes.length === 0) return null;
  return (
    <div {...rest} ref={ref} className={cx('ds-fact-list', title && 'ds-fact-list--titled', className)}>
      {title ? (
        <Heading id={titleId} className="ds-fact-list__title">
          {title}
        </Heading>
      ) : null}
      {items.length > 0 ? (
        <dl className="ds-fact-list__rows" aria-labelledby={title ? titleId : undefined}>
          {items.map((item) => (
            <div key={item.id} className="ds-fact-list__row">
              <dt>{item.label}</dt>
              <dd>
                <Value item={item} />
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {shownNotes.map((note, index) => (
        <p key={index} className="ds-fact-list__note">
          {note}
        </p>
      ))}
    </div>
  );
});

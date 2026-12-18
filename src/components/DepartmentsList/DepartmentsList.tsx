import { forwardRef, useState } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { LinkButton } from '../Link/Link';
import { PanelSection } from '../PanelSection/PanelSection';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx } from '../_internal/refs';

export interface DepartmentsSectionProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  /** Section title ("Departments"). */
  title: string;
  /** Plain count after the title. */
  count?: number;
  /** Accessible name of the org chart icon button ("Open org chart"). */
  orgChartLabel: string;
  /** Called when the org chart icon button is pressed. */
  onOpenOrgChart?: () => void;
  /** Text shown when there are no rows ("No departments yet."). */
  emptyText: string;
  /** `DepartmentList` with its rows. Leave empty for the empty line. */
  children?: ReactNode;
  /** Controlled open state. */
  open?: boolean;
  /** Called with the next open state. */
  onOpenChange?: (open: boolean) => void;
}

/** The Departments section of the side panel: a panel section with a count, an org chart button and the department rows. */
export const DepartmentsSection = forwardRef<HTMLElement, DepartmentsSectionProps>(function DepartmentsSection(
  { title, count, orgChartLabel, onOpenOrgChart, emptyText, children, className, ...rest },
  ref,
) {
  const hasRows = Boolean(children);
  return (
    <PanelSection
      {...rest}
      ref={ref}
      title={title}
      count={count}
      className={cx('ds-departments', className)}
      actions={
        <IconButton size="sm" label={orgChartLabel} onClick={onOpenOrgChart}>
          <Icon name="org-chart" />
        </IconButton>
      }
    >
      {hasRows ? children : <p className="ds-departments__empty">{emptyText}</p>}
    </PanelSection>
  );
});

export interface TipBoxProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** The static header ("Tip"). Also names the region. */
  heading: string;
  /** The tip sentence. It is the whole link-styled button. */
  text: string;
  /** Tooltip of the tip button ("Put this phrase in the message box: ..."). */
  tooltip: string;
  /** Called when the tip text is pressed: put the phrase in the composer. Nothing is sent. */
  onUse?: () => void;
  /** Label of the dismiss action ("Got it"). */
  gotItLabel: string;
  /** Called when "Got it" is pressed. */
  onGotIt?: () => void;
  /** Label of the next action ("Next tip"). Pass it only when two or more tips apply. */
  nextLabel?: string;
  /** Called when "Next tip" is pressed. The new text is announced politely. */
  onNext?: () => void;
}

/** The tip box: a plain section under Departments, no fill and no box. The tip text puts its phrase in the composer. */
export const TipBox = forwardRef<HTMLElement, TipBoxProps>(function TipBox(
  { heading, text, tooltip, onUse, gotItLabel, onGotIt, nextLabel, onNext, className, ...rest },
  ref,
) {
  const [announced, setAnnounced] = useState('');
  return (
    <section {...rest} ref={ref} aria-label={heading} className={cx('ds-tip', className)}>
      <h3 className="ds-tip__head">{heading}</h3>
      <div role="note" className="ds-tip__body">
        <Tooltip content={tooltip}>
          <LinkButton key={text} className="ds-tip__text" onClick={onUse}>
            {text}
          </LinkButton>
        </Tooltip>
      </div>
      <div className="ds-tip__actions">
        <Button variant="ghost" size="sm" onClick={onGotIt}>
          {gotItLabel}
        </Button>
        {nextLabel ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setAnnounced(text);
              onNext?.();
            }}
          >
            {nextLabel}
          </Button>
        ) : null}
      </div>
      <span role="status" aria-live="polite" className="ds-visually-hidden">
        {announced ? text : ''}
      </span>
    </section>
  );
});

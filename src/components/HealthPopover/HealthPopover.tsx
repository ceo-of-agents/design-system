import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '../Button/Button';
import type { ButtonVariant } from '../Button/Button';
import { ConfirmBar } from '../ConfirmBar/ConfirmBar';
import { Icon } from '../Icon/Icon';
import { Popover } from '../Popover/Popover';
import { SpinnerGlyph } from '../_internal/spinner';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx } from '../_internal/refs';

export type HealthState = 'ok' | 'syncing' | 'local' | 'attention' | 'sync' | 'problem';

export interface HealthAction {
  id: string;
  label: string;
  /** Label while it runs ("Syncing…"). */
  loadingLabel?: string;
  loading?: boolean;
  disabled?: boolean;
  /** Wraps the button in a Tooltip (a disabled action that says why). */
  tooltip?: string;
  /** At most one `primary` in the popover. */
  variant?: Extract<ButtonVariant, 'primary' | 'quiet' | 'ghost'>;
  onClick?: () => void;
}

export interface IgnoredRuleGroup {
  heading: string;
  note?: string;
  rules: string[];
}

export interface IgnoredRules {
  /** The one line ("1 saved permission rule is ignored"). */
  summary: string;
  /** The stronger first sentence when rules skip a question card. */
  warning?: string;
  showLabel: string;
  hideLabel: string;
  groups: IgnoredRuleGroup[];
  /** "Clean up": shown only when some rules are in the local settings. */
  cleanUpLabel?: string;
  confirmQuestion?: string;
  confirmLabel?: string;
  /** Confirm label while it works ("Removing…"). */
  confirmingLabel?: string;
  cancelLabel?: string;
  cleaning?: boolean;
  /** Failed removal message, drawn as an alert. */
  error?: string;
  onCleanUp?: () => void;
}

export interface LeftoverProcess {
  id: string;
  text: string;
  stopLabel: string;
  stoppingLabel: string;
  stopping?: boolean;
  /** Failed stop message, drawn as an alert under the row. */
  error?: string;
  onStop?: () => void;
}

export interface HealthPopoverProps {
  state: HealthState;
  /** The state word on the button ("Sync OK", "Needs sync"). */
  label: string;
  /** Accessible name of the button and of the dialog ("Workspace health: Sync OK"). */
  name: string;
  /** The lead sentence; it starts with the label. */
  lead: string;
  /** Plain lines in small muted text (changes not synced, last synced). */
  syncLines?: string[];
  actions?: HealthAction[];
  rules?: IgnoredRules;
  processes?: LeftoverProcess[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Draws the popover in place with no trigger, for documentation grids. */
  inline?: boolean;
}

function Mark({ state }: { state: HealthState }) {
  if (state === 'ok') return <Icon name="check" size={12} />;
  if (state === 'syncing') return <SpinnerGlyph />;
  if (state === 'local') return <span className="ds-health__dot" />;
  return <Icon name="alert" size={12} />;
}

function Rules({ rules }: { rules: IgnoredRules }) {
  const [shown, setShown] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const hasClean = Boolean(rules.cleanUpLabel);
  return (
    <div className="ds-health__rules">
      {rules.warning ? <p className="ds-health__warning">{rules.warning}</p> : null}
      <div className="ds-health__rules-row">
        <span className="ds-health__small">{rules.summary}</span>
        <Button size="sm" variant="ghost" aria-expanded={shown} onClick={() => setShown(!shown)}>
          {shown ? rules.hideLabel : rules.showLabel}
        </Button>
        {hasClean && !confirming ? (
          <Button size="sm" variant="quiet" onClick={() => setConfirming(true)}>
            {rules.cleanUpLabel}
          </Button>
        ) : null}
      </div>
      {confirming ? (
        <ConfirmBar
          question={rules.confirmQuestion ?? ''}
          confirmLabel={rules.cleaning ? (rules.confirmingLabel ?? '') : (rules.confirmLabel ?? '')}
          cancelLabel={rules.cancelLabel ?? ''}
          confirmVariant="primary"
          onConfirm={() => rules.onCleanUp?.()}
          onCancel={() => setConfirming(false)}
        />
      ) : null}
      {rules.error ? (
        <p role="alert" className="ds-health__error">
          {rules.error}
        </p>
      ) : null}
      {shown
        ? rules.groups.map((group) => (
            <div key={group.heading} className="ds-health__group">
              <p className="ds-health__heading">{group.heading}</p>
              {group.note ? <p className="ds-health__small">{group.note}</p> : null}
              <ul className="ds-health__list">
                {group.rules.map((rule) => (
                  <li key={rule} className="ds-health__rule" title={rule}>
                    {rule}
                  </li>
                ))}
              </ul>
            </div>
          ))
        : null}
    </div>
  );
}

/** The health button (state word with a mark, never colour alone) and the popover it opens. Quiet when all is well. */
export function HealthPopover({
  state,
  label,
  name,
  lead,
  syncLines,
  actions,
  rules,
  processes,
  open,
  defaultOpen,
  onOpenChange,
  inline = false,
}: HealthPopoverProps) {
  const previous = useRef(state);
  const done = previous.current === 'syncing' && state === 'ok';
  useEffect(() => {
    previous.current = state;
  }, [state]);
  const anyStopping = processes?.some((p) => p.stopping) ?? false;
  const trigger = (
    <Button
      variant="ghost"
      size="sm"
      aria-label={name}
      leadingIcon={
        <span className="ds-health__mark" aria-hidden="true">
          <Mark state={state} />
        </span>
      }
      className={cx('ds-health-btn', `ds-health-btn--${state}`, done && 'is-done')}
    >
      {label}
    </Button>
  );
  const actionButtons = actions?.map((action) => {
    const button = (
      <Button
        key={action.id}
        size="sm"
        variant={action.variant ?? 'quiet'}
        loading={action.loading}
        disabled={action.disabled}
        onClick={action.onClick}
      >
        {action.loading && action.loadingLabel ? action.loadingLabel : action.label}
      </Button>
    );
    return action.tooltip ? (
      <Tooltip key={action.id} content={action.tooltip} placement="top">
        <span className="ds-health__tip">{button}</span>
      </Tooltip>
    ) : (
      button
    );
  });
  const body: ReactNode = (
    <>
      {syncLines && syncLines.length > 0 ? (
        <ul className="ds-health__lines">
          {syncLines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
      {rules ? <Rules rules={rules} /> : null}
      {processes && processes.length > 0 ? (
        <ul className="ds-health__processes">
          {processes.map((p) => (
            <li key={p.id} className="ds-health__process">
              <span className="ds-health__small">{p.text}</span>
              <Button size="sm" variant="quiet" loading={p.stopping} disabled={anyStopping && !p.stopping} onClick={p.onStop}>
                {p.stopping ? p.stoppingLabel : p.stopLabel}
              </Button>
              {p.error ? (
                <p role="alert" className="ds-health__error">
                  {p.error}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
  return (
    <Popover
      label={name}
      title={lead}
      actions={actionButtons && actionButtons.length > 0 ? actionButtons : undefined}
      trigger={inline ? undefined : trigger}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      align="end"
      inline={inline}
      className="ds-health-popover"
    >
      {body}
    </Popover>
  );
}

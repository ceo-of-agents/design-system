import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';
import { LinkButton } from '../Link/Link';
import { TextInput } from '../TextInput/TextInput';
import { cx } from '../_internal/refs';

export interface PermissionCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children' | 'onChange'> {
  /** "Permission needed". */
  title: string;
  /** What the agent wants to do. */
  summary: ReactNode;
  /** The rule offered for saving, prefilled and editable. Leave it out when no rule is offered. */
  rule?: { label: string; value: string };
  allowLabel: string;
  alwaysAllowLabel?: string;
  denyLabel: string;
  /** "Change how this org asks for permission". Left out where no org exists yet. */
  changeLabel?: string;
  onAllow?: () => void;
  /** Saves the edited rule. */
  onAlwaysAllow?: (rule: string) => void;
  onDeny?: () => void;
  onChange?: () => void;
  /** Only "Allow" is filled while the card is the view's last item. Default true. */
  last?: boolean;
  /** Focus goes to "Allow" when the card arrives. Set it only when the thread is focused; otherwise announce it. */
  autoFocus?: boolean;
  /** Resolved: the card gives way to a system line ("Permission: {rule}"). */
  resolvedLabel?: string;
  /** The card was answered and is going: it fades out and is inert and hidden from assistive technology. The app removes it (or sets `resolvedLabel`) after the exit. */
  leaving?: boolean;
  /** The question could not be shown as a card: this line replaces the summary and the rule. */
  unreadable?: { message: string; askLabel: string; onAsk?: () => void };
}

/** The agent asks to run something. Neutral card, one filled button, and a system line once resolved. */
export const PermissionCard = forwardRef<HTMLElement, PermissionCardProps>(function PermissionCard(
  { title, summary, rule, allowLabel, alwaysAllowLabel, denyLabel, changeLabel, onAllow, onAlwaysAllow, onDeny, onChange, last = true, autoFocus = false, resolvedLabel, leaving = false, unreadable, className, ...rest },
  ref,
) {
  const [ruleValue, setRuleValue] = useState(rule?.value ?? '');
  const ruleId = useId();
  const allowRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (autoFocus) allowRef.current?.focus();
  }, [autoFocus]);

  if (resolvedLabel) {
    return (
      <p ref={ref as React.Ref<HTMLParagraphElement>} {...(rest as HTMLAttributes<HTMLParagraphElement>)} className={cx('ds-permission-resolved', className)}>
        {resolvedLabel}
      </p>
    );
  }

  return (
    <Card {...rest} ref={ref} title={title} className={cx('ds-permission-card', leaving && 'is-leaving', className)} {...(leaving ? { inert: '', 'aria-hidden': true } : {})}>
      {unreadable ? (
        <>
          <p className="ds-permission-card__text">{unreadable.message}</p>
          <div className="ds-permission-card__buttons">
            <Button size="sm" variant="quiet" onClick={unreadable.onAsk}>
              {unreadable.askLabel}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="ds-permission-card__text">{summary}</p>
          {rule ? (
            <div className="ds-permission-card__rule">
              <label htmlFor={ruleId} className="ds-permission-card__rule-label">
                {rule.label}
              </label>
              <TextInput id={ruleId} variant="code" size="sm" value={ruleValue} onChange={(event) => setRuleValue(event.target.value)} />
            </div>
          ) : null}
          <div className="ds-permission-card__buttons">
            <Button ref={allowRef} size="sm" variant={last ? 'primary' : 'quiet'} onClick={onAllow}>
              {allowLabel}
            </Button>
            {rule && alwaysAllowLabel ? (
              <Button size="sm" variant="quiet" disabled={ruleValue.trim() === ''} onClick={() => onAlwaysAllow?.(ruleValue)}>
                {alwaysAllowLabel}
              </Button>
            ) : null}
            <Button size="sm" variant="quiet" onClick={onDeny}>
              {denyLabel}
            </Button>
          </div>
          {changeLabel ? (
            <LinkButton className="ds-permission-card__change" onClick={onChange}>
              {changeLabel}
            </LinkButton>
          ) : null}
        </>
      )}
    </Card>
  );
});

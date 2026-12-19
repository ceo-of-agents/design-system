import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { HTMLAttributes, ReactNode, RefObject } from 'react';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';
import { LinkButton } from '../Link/Link';
import { TextInput } from '../TextInput/TextInput';
import { durationMs, usePrefersReducedMotion } from '../_internal/motion';
import { cx, mergeRefs } from '../_internal/refs';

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
  /**
   * Called when the exit is over: after the fade (fast) and the fold (fold), or after one frame under reduced motion. The app removes the row then
   * (it can keep the resolved line). With `onLeft` the card sits in a slot that folds its height and gap closed after the fade; without it only the fade runs.
   */
  onLeft?: () => void;
  /** Where focus goes when it was inside the card as it leaves and no other pending card follows. Without it focus goes to the log. */
  returnFocusRef?: RefObject<HTMLElement>;
  /** The question could not be shown as a card: this line replaces the summary and the rule. */
  unreadable?: { message: string; askLabel: string; onAsk?: () => void };
}

/** The agent asks to run something. Neutral card, one filled button, and a system line once resolved. */
export const PermissionCard = forwardRef<HTMLElement, PermissionCardProps>(function PermissionCard(
  { title, summary, rule, allowLabel, alwaysAllowLabel, denyLabel, changeLabel, onAllow, onAlwaysAllow, onDeny, onChange, last = true, autoFocus = false, resolvedLabel, leaving = false, onLeft, returnFocusRef, unreadable, className, ...rest },
  ref,
) {
  const [ruleValue, setRuleValue] = useState(rule?.value ?? '');
  const ruleId = useId();
  const allowRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (autoFocus) allowRef.current?.focus();
  }, [autoFocus]);

  const reduced = usePrefersReducedMotion();
  const cardRef = useRef<HTMLElement | null>(null);
  const [folding, setFolding] = useState(false);
  const foldedLine = useRef(false);
  const onLeftRef = useRef(onLeft);
  onLeftRef.current = onLeft;
  const slotted = Boolean(onLeft);

  // Focus inside the card as it leaves moves on before the card goes inert: next pending card, else the given element, else the log.
  useLayoutEffect(() => {
    if (!leaving) return;
    const el = cardRef.current;
    if (!el || !el.contains(document.activeElement)) return;
    const all = Array.from(document.querySelectorAll<HTMLElement>('.ds-permission-card:not(.is-leaving)'));
    const next = all.find((c) => el.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING);
    const allow = next?.querySelector<HTMLElement>('[data-permission-allow]');
    if (allow) {
      allow.focus();
      return;
    }
    if (returnFocusRef?.current) {
      returnFocusRef.current.focus();
      return;
    }
    const log = el.closest<HTMLElement>('[role="log"]');
    if (log) {
      if (!log.hasAttribute('tabindex')) log.setAttribute('tabindex', '-1');
      log.focus({ preventScroll: true });
    }
  }, [leaving, returnFocusRef]);

  // The exit: fade (fast), then fold (fold), then hand over. Under reduced motion one frame.
  useEffect(() => {
    if (!leaving || !slotted) {
      setFolding(false);
      return undefined;
    }
    const fade = reduced ? durationMs('frame') : durationMs('fast');
    const total = reduced ? durationMs('frame') : fade + durationMs('fold');
    const foldTimer = setTimeout(() => {
      foldedLine.current = true;
      setFolding(true);
    }, fade);
    const doneTimer = setTimeout(() => onLeftRef.current?.(), total);
    return () => {
      clearTimeout(foldTimer);
      clearTimeout(doneTimer);
    };
  }, [leaving, slotted, reduced]);

  if (resolvedLabel && !(slotted && leaving)) {
    return (
      <p
        ref={ref as React.Ref<HTMLParagraphElement>}
        {...(rest as HTMLAttributes<HTMLParagraphElement>)}
        className={cx('ds-permission-resolved', slotted && foldedLine.current && 'is-settled', className)}
      >
        {resolvedLabel}
      </p>
    );
  }

  const card = (
    <Card {...rest} ref={mergeRefs(ref, cardRef)} title={title} className={cx('ds-permission-card', leaving && 'is-leaving', className)} {...(leaving ? { inert: '', 'aria-hidden': true } : {})}>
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
            <Button ref={allowRef} data-permission-allow="" size="sm" variant={last ? 'primary' : 'quiet'} onClick={onAllow}>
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
  if (!slotted) return card;
  return (
    <div className={cx('ds-permission-slot', leaving && 'is-leaving', folding && 'is-folding', resolvedLabel ? 'is-resolving' : 'is-removing')}>
      <div className="ds-permission-slot__card">{card}</div>
      {folding && resolvedLabel ? <p className="ds-permission-resolved ds-permission-slot__line">{resolvedLabel}</p> : null}
    </div>
  );
});

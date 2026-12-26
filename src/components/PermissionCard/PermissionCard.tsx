import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { HTMLAttributes, ReactNode, RefObject } from 'react';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';
import { LinkButton } from '../Link/Link';
import { durationMs, usePrefersReducedMotion } from '../_internal/motion';
import { cx, mergeRefs } from '../_internal/refs';
import { PermissionCode } from './PermissionCode';
import { PermissionSave } from './PermissionSave';

export interface PermissionCardCode {
  /** The full text. An array: the parts of a one-line command; each is drawn on its own line, joined they are the text. */
  text: string | readonly string[];
  /** Small label above the block ("What it sends"). */
  label?: string;
}

export interface PermissionCardChoice {
  kind: 'start' | 'exact';
  text: string;
}

export interface PermissionCardNote {
  text: string;
  /** Default `plain`. `warning` draws the alert icon in the warning colour. */
  tone?: 'plain' | 'warning';
}

export interface PermissionCardSave {
  /** "Always allow commands that start with". */
  sentence: ReactNode;
  /** What is saved, in code type. */
  code?: string;
  /** Notes that apply now (already chosen by the app), in order. */
  notes: readonly PermissionCardNote[];
  /** "Applies to every chat of this org on this computer. ..." */
  scope: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Only for commands. */
  edit?: {
    /** "Edit". */
    label: string;
    /** "Edit the command to allow". */
    ariaLabel: string;
    /** "What to allow". */
    kindLabel: string;
    /** "Commands that start with". */
    startLabel: string;
    /** "One exact command". */
    exactLabel: string;
    /** "Command". */
    fieldLabel: string;
    initial: { kind: 'start' | 'exact'; start: string; exact: string };
    /** The text is not valid: shown under the field, notes hide, confirm is `aria-disabled`. */
    error?: string;
    /** The current choice: when the form opens, on each change, and null when the form closes (Cancel, Esc). */
    onChange?: (choice: PermissionCardChoice | null) => void;
  };
}

export interface PermissionCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children' | 'onChange'> {
  /** "Permission needed". */
  title: string;
  /** What the agent wants to do, in a sentence. Names in `<code>` are drawn in code type. Never pass HTML from the request. */
  summary: ReactNode;
  /** The thing asked for, whole, as code. */
  code?: PermissionCardCode;
  /** Small lines under the block, such as "It keeps running in the background.". */
  codeNotes?: readonly string[];
  /** "Long text: scroll to read all of it.", shown only while a block scrolls. */
  scrollLabel?: string;
  /** Step 2, what "Always allow" would save. With `alwaysAllowLabel` it gives the "Always allow" button. */
  save?: PermissionCardSave;
  /** Why it can only be allowed once. Shown under the buttons when there is no `save`. */
  onceOnly?: string;
  allowLabel: string;
  alwaysAllowLabel?: string;
  denyLabel: string;
  /** "Change how this org asks for permission". Left out where no org exists yet. */
  changeLabel?: string;
  onAllow?: () => void;
  /**
   * Called by the confirm button of step 2 only. `choice` is given while the edit form is open. A result of `false`
   * (refused) moves focus to the field. No second call is made while a returned promise is pending.
   */
  onAlwaysAllow?: (choice?: PermissionCardChoice) => void | boolean | Promise<void | boolean>;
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
  /** The question could not be shown as a card: this line replaces the request. */
  unreadable?: { message: string; askLabel: string; onAsk?: () => void };
}

/**
 * The agent asks to run something. Step 1 is the request, whole. "Always allow" saves nothing: it opens step 2, which
 * says what would be saved. Neutral card, one filled button, and a system line once resolved.
 */
export const PermissionCard = forwardRef<HTMLElement, PermissionCardProps>(function PermissionCard(
  { title, summary, code, codeNotes, scrollLabel, save, onceOnly, allowLabel, alwaysAllowLabel, denyLabel, changeLabel, onAllow, onAlwaysAllow, onDeny, onChange, last = true, autoFocus = false, resolvedLabel, leaving = false, onLeft, returnFocusRef, unreadable, className, ...rest },
  ref,
) {
  const summaryId = useId();
  const [step, setStep] = useState<1 | 2>(1);
  const canSave = Boolean(save && alwaysAllowLabel);
  const stepTwo = step === 2 && canSave;
  const alwaysRef = useRef<HTMLButtonElement | null>(null);
  const takeFocus = useRef(false);
  const lostFocus = useRef(false);
  const backToAlways = useRef(false);
  const pending = useRef(false);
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

  // Back in step 1: after Cancel focus goes to "Always allow"; if what could be saved went away, to "Allow" when the step held focus.
  useLayoutEffect(() => {
    if (step === 2 && !canSave) {
      setStep(1);
      if (lostFocus.current) allowRef.current?.focus();
      lostFocus.current = false;
    } else if (step === 1 && backToAlways.current) {
      backToAlways.current = false;
      alwaysRef.current?.focus();
    }
  }, [step, canSave]);

  // Focus inside the card as it leaves moves on before the card goes inert: next pending card, else the given element, else the log.
  useLayoutEffect(() => {
    if (!leaving) return;
    const el = cardRef.current;
    if (!el || !el.contains(document.activeElement)) return;
    const all = Array.from(document.querySelectorAll<HTMLElement>('.ds-permission-card:not(.is-leaving)'));
    const next = all.find((c) => el.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING);
    const allow = next?.querySelector<HTMLElement>('[data-permission-allow]');
    // A next card that already shows step 2 has no "Allow": its step takes focus.
    const target = allow ?? next?.querySelector<HTMLElement>('[data-permission-step]');
    if (target) {
      target.focus();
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
          <p id={summaryId} className="ds-permission-card__text">
            {summary}
          </p>
          {code ? <PermissionCode code={code} scrollLabel={scrollLabel} labelledBy={summaryId} /> : null}
          {codeNotes?.length ? (
            <div className="ds-permission-card__code-notes">
              {codeNotes.map((note, index) => (
                <p key={index} className="ds-permission-code__small">
                  {note}
                </p>
              ))}
            </div>
          ) : null}
          {stepTwo && save ? (
            <PermissionSave
              save={save}
              scrollLabel={scrollLabel}
              last={last}
              onConfirm={(choice) => onAlwaysAllow?.(choice)}
              onCancel={() => {
                backToAlways.current = true;
                setStep(1);
              }}
              takeFocus={takeFocus}
              lostFocus={lostFocus}
              pending={pending}
            />
          ) : (
            <>
              <div className="ds-permission-card__buttons">
                <Button ref={allowRef} data-permission-allow="" size="sm" variant={last ? 'primary' : 'quiet'} onClick={onAllow}>
                  {allowLabel}
                </Button>
                {canSave ? (
                  <Button
                    ref={alwaysRef}
                    size="sm"
                    variant="quiet"
                    aria-expanded={false}
                    onClick={() => {
                      takeFocus.current = true;
                      setStep(2);
                    }}
                  >
                    {alwaysAllowLabel}
                  </Button>
                ) : null}
                <Button size="sm" variant="quiet" onClick={onDeny}>
                  {denyLabel}
                </Button>
              </div>
              {!save && onceOnly ? <p className="ds-permission-card__muted">{onceOnly}</p> : null}
              {changeLabel ? (
                <LinkButton className="ds-permission-card__change" onClick={onChange}>
                  {changeLabel}
                </LinkButton>
              ) : null}
            </>
          )}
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

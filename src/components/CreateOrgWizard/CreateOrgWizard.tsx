import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Button } from '../Button/Button';
import { Dialog } from '../Dialog/Dialog';
import { Disclosure } from '../Disclosure/Disclosure';
import { Icon } from '../Icon/Icon';
import { SpinnerGlyph } from '../_internal/spinner';
import { cx } from '../_internal/refs';
import { WizardHelp, WizardSubhead } from './WizardParts';

export type WizardStageState = 'done' | 'current' | 'upcoming';

export interface WizardStage {
  id: string;
  label: string;
  /** "about 2 min". */
  duration?: string;
  state: WizardStageState;
}

export type WizardStepState = 'current' | 'done' | 'attention' | 'visited' | 'unvisited';

export interface WizardStep {
  id: string;
  label: string;
  state: WizardStepState;
  /** The words after the mark for a state with an icon ("Done", "Needs attention"). Visually hidden. */
  stateWord?: string;
}

export interface CreateOrgWizardProps {
  /** The dialog's accessible name and strip heading ("Create a new org"). */
  title: string;
  backLabel: string;
  onBack: () => void;
  stagesLabel: string;
  stages: WizardStage[];
  /** Left column. Omit it on the screens that stand alone (Start, Setup type). */
  stepsLabel?: string;
  steps?: WizardStep[];
  onStepSelect?: (id: string) => void;
  /** The list is frozen while the setup runs. */
  stepsFrozen?: boolean;
  /**
   * The step list is for reading only: items are not buttons and take no focus or click. Off by default.
   * Each step is marked done, current or upcoming, and the state is also said in words (see `stateWords`).
   */
  stepsReadOnly?: boolean;
  /** Keep the strip's content clear of the macOS window buttons in a frameless window (default false; leave it off on Windows). The strip is always a window drag region. */
  windowButtonsInset?: boolean;
  /**
   * The words for a state ("Done", "Current", "Upcoming"), visually hidden, added after each stage and step label so
   * the state is not only a mark or a colour. A step's own `stateWord` wins. Unset: no extra words.
   */
  stateWords?: Partial<Record<WizardStageState, string>>;
  /** "Step 3 of 13". */
  counter?: string;
  /** The step's name; it is the `<h2>` and takes focus when `stepKey` changes. */
  stepTitle: string;
  stepKey: string;
  /** The one-line unlock text ("Unlocks: …"). */
  unlock?: string;
  /** A small heading under the title ("What you will need"). Drawn with `WizardSubhead`. */
  subhead?: ReactNode;
  /** A line of help under the title and subhead. Drawn with `WizardHelp`. */
  help?: ReactNode;
  /**
   * `step` (default) is a question step. `stage` lets a non-question view (get ready, run, asking, done, failed) sit
   * inside the shell: no counter, step title, unlock line or footer, and no padding of its own (the view brings its own).
   */
  variant?: 'step' | 'stage';
  /** Hide the step title (and its focus move). Implied by `variant="stage"`. */
  titleHidden?: boolean;
  /** Hide the Back and Next footer. Implied by `variant="stage"`. */
  footerHidden?: boolean;
  /** Play a short enter transition on the step's content when `stepKey` changes. One-frame fade under reduced motion. Off by default. */
  animateStep?: boolean;
  /** An optional Notice above the fields. */
  notice?: ReactNode;
  /** The fields. */
  children?: ReactNode;
  /** A polite line that announces a change ("The setup now has 13 steps."). */
  announce?: string;
  /** Footer: Back is hidden on the first step. */
  footerBackLabel?: string;
  onFooterBack?: () => void;
  nextLabel: string;
  nextLoadingLabel?: string;
  nextLoading?: boolean;
  onNext?: () => void;
}

/**
 * The create-an-org view: a strip, the stage bar, the step list and the step's form. Enter in a one-line input and
 * Cmd or Ctrl+Enter anywhere in the form mean Next. Each screen has one primary: Next.
 */
export function CreateOrgWizard(props: CreateOrgWizardProps) {
  const { title, backLabel, onBack, stagesLabel, stages, stepsLabel, steps, onStepSelect, stepsFrozen = false, stepsReadOnly = false, windowButtonsInset = false, stateWords, variant = 'step' } = props;
  const stage = variant === 'stage';
  const titleHidden = stage || props.titleHidden === true;
  const footerHidden = stage || props.footerHidden === true;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!titleHidden) headingRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.stepKey]);
  // The enter transition plays only once the step has changed, never on the first render.
  const firstKey = useRef(props.stepKey);
  const changed = useRef(false);
  if (firstKey.current !== props.stepKey) changed.current = true;
  const entering = props.animateStep === true && changed.current;

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || event.defaultPrevented) return;
    const target = event.target as HTMLElement;
    const oneLine = target instanceof HTMLInputElement && ['text', 'search', 'url', 'email'].includes(target.type);
    if ((event.metaKey || event.ctrlKey) || oneLine) {
      event.preventDefault();
      props.onNext?.();
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="ds-wizard">
      <header className={cx('ds-wizard__strip', windowButtonsInset && 'has-window-inset')}>
        <Button variant="ghost" size="sm" leadingIcon={<Icon name="back" size={16} />} onClick={onBack}>
          {backLabel}
        </Button>
        <h2 className="ds-wizard__heading">{title}</h2>
      </header>
      <ol aria-label={stagesLabel} className="ds-wizard__stages">
        {stages.map((stage, index) => (
          <li key={stage.id} className={cx('ds-wizard__stage', `is-${stage.state}`)} aria-current={stage.state === 'current' ? 'step' : undefined}>
            <span className="ds-wizard__num" aria-hidden="true">
              {stage.state === 'done' ? <Icon name="check" size={12} /> : index + 1}
            </span>
            <span>{stage.label}</span>
            {stateWords?.[stage.state] ? <span className="ds-visually-hidden">{stateWords[stage.state]}</span> : null}
            {stage.duration ? <span className="ds-wizard__duration">{stage.duration}</span> : null}
          </li>
        ))}
      </ol>
      <div className="ds-wizard__body">
        {steps && stepsLabel ? (
          <nav aria-label={stepsLabel} className="ds-wizard__steps">
            <ol>
              {steps.map((step) => {
                const clickable = !stepsFrozen && !stepsReadOnly && step.state !== 'unvisited';
                const mapped: WizardStageState = step.state === 'done' ? 'done' : step.state === 'current' ? 'current' : 'upcoming';
                const word = step.stateWord && (step.state === 'done' || step.state === 'attention') ? step.stateWord : step.state === 'attention' ? undefined : stateWords?.[mapped];
                const inner = (
                  <>
                    {step.state === 'done' ? (
                      <span className="ds-wizard__mark" aria-hidden="true">
                        <Icon name="check" size={12} />
                      </span>
                    ) : null}
                    {step.state === 'attention' ? (
                      <span className="ds-wizard__mark ds-wizard__attention" aria-hidden="true">
                        <Icon name="alert" size={12} />
                      </span>
                    ) : null}
                    <span>{step.label}</span>
                    {word ? <span className="ds-visually-hidden">{word}</span> : null}
                  </>
                );
                return (
                  <li key={step.id}>
                    {stepsReadOnly ? (
                      <span className={cx('ds-wizard__step', 'is-readonly', `is-${step.state}`)} aria-current={step.state === 'current' ? 'step' : undefined}>
                        {inner}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className={cx('ds-wizard__step', `is-${step.state}`)}
                        aria-current={step.state === 'current' ? 'step' : undefined}
                        aria-disabled={!clickable || undefined}
                        onClick={() => (clickable ? onStepSelect?.(step.id) : undefined)}
                      >
                        {inner}
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : null}
        <main className={cx('ds-wizard__main', stage && 'is-stage', !(steps && stepsLabel) && 'is-centered')} onKeyDown={onKeyDown}>
          {(() => {
            const content = (
              <>
                {props.counter && !stage ? (
                  <p className="ds-wizard__counter" aria-live="polite">
                    {props.counter}
                  </p>
                ) : null}
                {titleHidden ? null : (
                  <h2 ref={headingRef} tabIndex={-1} className="ds-wizard__title">
                    {props.stepTitle}
                  </h2>
                )}
                {props.unlock && !stage ? <p className="ds-wizard__unlock">{props.unlock}</p> : null}
                {props.subhead ? <WizardSubhead>{props.subhead}</WizardSubhead> : null}
                {props.help ? <WizardHelp>{props.help}</WizardHelp> : null}
                {props.notice}
                <div className="ds-wizard__form">{props.children}</div>
                {footerHidden ? null : (
                  <footer className="ds-wizard__footer">
                    {props.footerBackLabel ? (
                      <Button variant="quiet" onClick={props.onFooterBack}>
                        {props.footerBackLabel}
                      </Button>
                    ) : null}
                    <Button variant="primary" loading={props.nextLoading} onClick={props.onNext}>
                      {props.nextLoading && props.nextLoadingLabel ? props.nextLoadingLabel : props.nextLabel}
                    </Button>
                  </footer>
                )}
              </>
            );
            return props.animateStep ? (
              <div key={props.stepKey} className={cx('ds-wizard__step-body', entering && 'ds-enter')}>
                {content}
              </div>
            ) : (
              content
            );
          })()}
        </main>
      </div>
      <span className="ds-visually-hidden" role="status" aria-live="polite">
        {props.announce}
      </span>
    </div>
  );
}

export interface ChoiceOption {
  id: string;
  title: string;
  meaning?: string;
  /** The neutral "Suggested" chip text. */
  suggested?: string;
  disabled?: boolean;
}

export interface ChoiceCardsProps {
  /** The question. */
  legend: string;
  help?: string;
  /** An error line under the cards, with the field error look. Sets `aria-invalid` and links the message. */
  error?: ReactNode;
  /** Radio (default) or checkbox cards. */
  multiple?: boolean;
  columns?: 1 | 2;
  options: ChoiceOption[];
  /** The chosen ids. */
  value: string[];
  onChange: (value: string[]) => void;
}

/** Radio or checkbox cards. The input is a native radio or checkbox inside the label; the chosen card has a 2 px ink ring. */
export function ChoiceCards({ legend, help, error, multiple = false, columns = 1, options, value, onChange }: ChoiceCardsProps) {
  const name = useId();
  const helpId = useId();
  const errorId = useId();
  const hasError = error !== undefined && error !== null && error !== false && error !== '';
  const describedBy = [help ? helpId : undefined, hasError ? errorId : undefined].filter(Boolean).join(' ') || undefined;
  return (
    <fieldset className="ds-choice" aria-describedby={describedBy} aria-invalid={hasError || undefined}>
      <legend>{legend}</legend>
      {help ? (
        <p id={helpId} className="ds-choice__help">
          {help}
        </p>
      ) : null}
      <div className={cx('ds-choice__grid', columns === 2 && 'is-two')}>
        {options.map((option) => {
          const checked = value.includes(option.id);
          return (
            <label key={option.id} className={cx('ds-choice__card', checked && 'is-checked', option.disabled && 'is-disabled')}>
              <input
                type={multiple ? 'checkbox' : 'radio'}
                name={name}
                checked={checked}
                disabled={option.disabled}
                onChange={() => onChange(multiple ? (checked ? value.filter((id) => id !== option.id) : [...value, option.id]) : [option.id])}
              />
              <span className="ds-choice__title">
                {option.title}
                {option.suggested ? <span className="ds-choice__chip">{option.suggested}</span> : null}
              </span>
              {option.meaning ? <span className="ds-choice__meaning">{option.meaning}</span> : null}
            </label>
          );
        })}
      </div>
      <div aria-live="polite" className="ds-choice__feedback">
        {hasError ? (
          <p id={errorId} className="ds-field__error">
            <Icon name="alert" size={16} className="ds-field__error-icon" />
            <span>{error}</span>
          </p>
        ) : null}
      </div>
    </fieldset>
  );
}

export interface WizardMilestone {
  id: string;
  label: string;
  done: boolean;
  /** Hidden words naming the state ("Done", "Waiting"). */
  stateWord: string;
}

export interface CreateOrgRunProps {
  /** "Creating {name}". Takes focus. */
  title: string;
  /** The current phase; the caller throttles it. */
  phase: string;
  /** The elapsed time ("0:42") and its accessible name ("Elapsed time 0:42"). */
  elapsed: string;
  elapsedLabel: string;
  milestonesLabel: string;
  milestones: WizardMilestone[];
  stopLabel: string;
  onStop?: () => void;
  /** Permission cards of the run, drawn under the list. */
  children?: ReactNode;
  /** The "Show details" disclosure: its label and the steps it lists. */
  detailsLabel?: string;
  details?: ReactNode;
}

/** The run: a Spinner, the phase and the time on one line, then milestones. There is no progress bar. */
export function CreateOrgRun({ title, phase, elapsed, elapsedLabel, milestonesLabel, milestones, stopLabel, onStop, children, detailsLabel, details }: CreateOrgRunProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <section className="ds-wizard-run">
      <h2 ref={ref} tabIndex={-1} className="ds-wizard__title">
        {title}
      </h2>
      <p className="ds-wizard-run__line">
        <SpinnerGlyph />
        <span aria-hidden="true">{phase}</span>
        <span className="ds-visually-hidden" role="status" aria-live="polite">
          {phase}
        </span>
        <span aria-label={elapsedLabel} className="ds-wizard-run__time">
          {elapsed}
        </span>
      </p>
      <ul aria-label={milestonesLabel} className="ds-wizard-run__list">
        {milestones.map((item) => (
          <li key={item.id} className={cx(item.done && 'is-done')}>
            <span className="ds-wizard-run__mark" aria-hidden="true">
              {item.done ? <Icon name="check" size={16} /> : null}
            </span>
            <span>{item.label}</span>
            <span className="ds-visually-hidden">{item.stateWord}</span>
          </li>
        ))}
      </ul>
      {children}
      {detailsLabel && details ? (
        <Disclosure label={detailsLabel}>{details}</Disclosure>
      ) : null}
      <footer className="ds-wizard__footer">
        <Button variant="quiet" onClick={onStop}>
          {stopLabel}
        </Button>
      </footer>
    </section>
  );
}

export interface WizardConfirmDialogProps {
  open: boolean;
  /** "Discard this setup?" or "Stop creating the org?". */
  title: string;
  message: string;
  /** The safe action: primary, first, focused ("Keep editing", "Keep going"). */
  keepLabel: string;
  /** The leaving action: quiet, never red ("Discard", "Stop"). */
  leaveLabel: string;
  onKeep: () => void;
  onLeave: () => void;
  inline?: boolean;
}

/** The Discard and Stop dialogs: an alert dialog where the safe action is primary and the leaving action is quiet. */
export function WizardConfirmDialog({ open, title, message, keepLabel, leaveLabel, onKeep, onLeave, inline }: WizardConfirmDialogProps) {
  const keepRef = useRef<HTMLButtonElement>(null);
  return (
    <Dialog
      open={open}
      onClose={onKeep}
      role="alertdialog"
      size="sm"
      title={title}
      inline={inline}
      initialFocus={keepRef}
      dismissOnScrim={false}
      actionsLayout="row"
      actions={
        <>
          <Button ref={keepRef} variant="primary" onClick={onKeep}>
            {keepLabel}
          </Button>
          <Button variant="quiet" onClick={onLeave}>
            {leaveLabel}
          </Button>
        </>
      }
    >
      <p>{message}</p>
    </Dialog>
  );
}

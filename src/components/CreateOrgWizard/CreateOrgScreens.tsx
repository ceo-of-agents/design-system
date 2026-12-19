import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';
import { Chip } from '../Chip/Chip';
import { Disclosure } from '../Disclosure/Disclosure';
import { FormField } from '../FormField/FormField';
import { Icon } from '../Icon/Icon';
import { Select } from '../Select/Select';
import { Textarea } from '../Textarea/Textarea';
import { cx } from '../_internal/refs';
import { ChoiceCards } from './CreateOrgWizard';
import { WizardFieldError, WizardSubhead, hasContent } from './WizardParts';
import type { ChoiceCardsProps } from './CreateOrgWizard';

/* ---- Shared parts ---- */

function useFocusOnMount() {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return ref;
}

function CodeBlock({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <pre className="ds-wizard-code" aria-label={label} tabIndex={0}>
      <code>{children}</code>
    </pre>
  );
}

/* ---- Summary ---- */

export interface SummaryItem {
  id: string;
  /** The question. */
  question: string;
  /** The answer; ignored when `later` is set. */
  answer?: string;
  /** Ids and paths are drawn in code type. */
  code?: boolean;
  /** A deferred answer: shows the "Later" chip and its note. */
  later?: boolean;
}

export interface SummarySection {
  id: string;
  /** The step's name, in sentence case. */
  title: string;
  /** Visible text of the Edit button ("Edit"). Leave it out for no Edit button on this section (one Edit for the group: `headingAction`). */
  editLabel?: string;
  /** Its accessible name ("Edit: Name"). */
  editAriaLabel?: string;
  onEdit?: () => void;
  items: SummaryItem[];
}

export interface SummaryTodos {
  /** "To-dos this setup adds: 3". */
  title: string;
  /** One row per to-do: the urgency word first (High is a chip, Normal and Low are plain small muted text), then the to-do text. */
  levels: { id: string; label: string; urgency: 'high' | 'normal' | 'low'; /** The word shown for the urgency ("High", "Normal", "Low"). */ urgencyLabel: string }[];
  /** "This setup adds no to-dos." shows when there are no levels. */
  emptyText: string;
}

export interface WizardSummaryProps {
  /** The line under the title on the express path ("Everything else takes a default…"). */
  intro?: string;
  sections: SummarySection[];
  /** The neutral chip text ("Later") and its note ("Becomes a to-do in your hq."). */
  laterLabel: string;
  laterNote: string;
  todos?: SummaryTodos;
  /** A choice for the add-on, drawn after the sections. */
  addon?: ChoiceCardsProps;
  /** A group heading drawn as a subhead above the sections. The section titles then drop one heading level. */
  heading?: ReactNode;
  /** One action beside the group `heading` (a single Edit for all sections, on the express path). */
  headingAction?: ReactNode;
  /** An error line under the summary, with the field error look. Sets `aria-invalid` and links the message. */
  error?: ReactNode;
}

/** The "Check your answers" screen: one section per step, each with an Edit button and a `<dl>` of question and answer. */
export function WizardSummary({ intro, sections, laterLabel, laterNote, todos, addon, heading, headingAction, error }: WizardSummaryProps) {
  const errorId = useId();
  const hasError = hasContent(error);
  const Section = heading ? 'h4' : 'h3';
  return (
    <div className="ds-wizard-summary" role="group" aria-invalid={hasError || undefined} aria-describedby={hasError ? errorId : undefined}>
      {heading ? (
        headingAction ? (
          <div className="ds-wizard-summary__head">
            <WizardSubhead>{heading}</WizardSubhead>
            {headingAction}
          </div>
        ) : (
          <WizardSubhead>{heading}</WizardSubhead>
        )
      ) : null}
      {intro ? <p className="ds-wizard-summary__intro">{intro}</p> : null}
      {sections.map((section) => (
        <section key={section.id} aria-labelledby={`ds-sum-${section.id}`} className="ds-wizard-summary__section">
          <div className="ds-wizard-summary__head">
            <Section id={`ds-sum-${section.id}`} className="ds-wizard-subhead">
              {section.title}
            </Section>
            {section.editLabel ? (
              <Button variant="ghost" size="sm" aria-label={section.editAriaLabel} onClick={section.onEdit}>
                {section.editLabel}
              </Button>
            ) : null}
          </div>
          <dl className="ds-wizard-summary__list">
            {section.items.map((item) => (
              <div key={item.id} className="ds-wizard-summary__row">
                <dt>{item.question}</dt>
                <dd className={cx(item.code && !item.later && 'is-code')}>
                  {item.later ? (
                    <>
                      <Chip>{laterLabel}</Chip> <span className="ds-wizard-summary__note">{laterNote}</span>
                    </>
                  ) : (
                    item.answer
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      {todos ? (
        <section aria-labelledby="ds-sum-todos" className="ds-wizard-summary__section">
          <h3 id="ds-sum-todos" className="ds-wizard-subhead">
            {todos.title}
          </h3>
          {todos.levels.length ? (
            <ul className="ds-wizard-summary__todos">
              {todos.levels.map((level) => (
                <li key={level.id} className="ds-wizard-summary__todo">
                  {level.urgency === 'high' ? (
                    <Chip tone="warning" icon="alert">
                      {level.urgencyLabel}
                    </Chip>
                  ) : (
                    <span className="ds-wizard-summary__urgency">{level.urgencyLabel}</span>
                  )}
                  <span className="ds-wizard-summary__todo-text">{level.label}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ds-wizard-summary__note">{todos.emptyText}</p>
          )}
        </section>
      ) : null}
      {addon ? <ChoiceCards {...addon} columns={2} /> : null}
      {hasError ? <WizardFieldError id={errorId}>{error}</WizardFieldError> : null}
    </div>
  );
}

/* ---- Folder ---- */

export interface WizardFolderProps {
  /** "Pick a folder with nothing in it, or make a new one in the dialog. …" */
  text: string;
  chooseLabel: string;
  changeLabel: string;
  onChoose?: () => void;
  /** The chosen path, in code type. */
  path?: string;
  /** A Form field label for the chosen folder ("Folder"). */
  pathLabel?: string;
  /** The problem with the folder, as a Form field error. */
  error?: string;
  /** Up to five entries in code type. */
  entries?: string[];
  /** "+3 more". */
  moreLabel?: string;
}

/** The folder step: text, a Choose folder button, then the path with Change; a problem is a Form field error. */
export function WizardFolder({ text, chooseLabel, changeLabel, onChoose, path, pathLabel = '', error, entries = [], moreLabel }: WizardFolderProps) {
  return (
    <div className="ds-wizard-folder">
      <p className="ds-wizard-folder__text">{text}</p>
      {path ? (
        <FormField label={pathLabel} error={error} variant="readonly">
          <span className="ds-wizard-folder__path">
            <code>{path}</code>
            <Button variant="quiet" size="sm" onClick={onChoose}>
              {changeLabel}
            </Button>
          </span>
        </FormField>
      ) : (
        <div>
          <Button variant="quiet" onClick={onChoose}>
            {chooseLabel}
          </Button>
        </div>
      )}
      {error && !path ? (
        <p role="alert" className="ds-wizard-folder__error">
          <Icon name="alert" size={12} /> {error}
        </p>
      ) : null}
      {entries.length ? (
        <ul className="ds-wizard-folder__entries" aria-label={pathLabel || undefined}>
          {entries.slice(0, 5).map((entry) => (
            <li key={entry}>
              <code>{entry}</code>
            </li>
          ))}
          {moreLabel ? <li className="ds-wizard-summary__note">{moreLabel}</li> : null}
        </ul>
      ) : null}
    </div>
  );
}

/* ---- Approval gates ---- */

export interface GateGroup {
  id: string;
  /** The `<h4>`: "On their own, and they tell you after". */
  title: string;
  rows: { id: string; /** The action id, in code type. */ action: string; meaning: string }[];
}

export interface GateChange {
  /** The field label ("Make something stricter"). */
  label: string;
  /** The empty first option ("Choose an action"). */
  placeholder: string;
  /** What can be changed: the action ids. */
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}

/** One gate in the per-gate list: its id, its current tier and the tiers it can move to. */
export interface GateRow {
  /** The action id (`merge`). */
  id: string;
  /** The current tier, in the words shown ("notice"). The Select is labelled "{id} ({currentTier})". */
  currentTier: string;
  /** The stricter or looser tiers it can move to. */
  options: { value: string; label: string }[];
}

export interface WizardGateChangesProps {
  /** "Make something stricter": an action that asks for more approval. */
  stricter?: GateChange;
  /** "Make something looser": an action that asks for less. */
  looser?: GateChange;
  /**
   * Per-gate mode: one Select per gate, labelled "{id} ({currentTier})", offering the stricter or looser tiers. It replaces
   * `stricter` and `looser` when set. Controlled by `values` (the chosen tier per gate id, "" for no change) and `onGateChange`.
   */
  gates?: GateRow[];
  values?: Record<string, string>;
  onGateChange?: (id: string, value: string) => void;
  /** The empty first option of each gate Select ("Keep as is"). */
  gatePlaceholder?: string;
}

/**
 * The Selects of the "Change some of them" state, drawn under the mode cards: stricter first, then looser, or with `gates`
 * one Select per gate.
 */
export function WizardGateChanges({ stricter, looser, gates, values = {}, onGateChange, gatePlaceholder = '' }: WizardGateChangesProps) {
  if (gates) {
    return (
      <div className="ds-wizard-gates__changes ds-wizard-gates__changes--gates">
        {gates.map((gate) => (
          <FormField key={gate.id} label={`${gate.id} (${gate.currentTier})`}>
            {(control) => (
              <Select {...control} value={values[gate.id] ?? ''} onChange={(event) => onGateChange?.(gate.id, event.target.value)}>
                <option value="">{gatePlaceholder}</option>
                {gate.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        ))}
      </div>
    );
  }
  return (
    <div className="ds-wizard-gates__changes">
      {[stricter, looser].map((change) =>
        change ? (
          <FormField key={change.label} label={change.label}>
            {(control) => (
              <Select {...control} value={change.value} onChange={(event) => change.onChange(event.target.value)}>
                <option value="">{change.placeholder}</option>
                {change.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        ) : null,
      )}
    </div>
  );
}

export interface WizardGatesProps {
  /** "Accept as shown" and "Change some of them". */
  mode: ChoiceCardsProps;
  /** The Selects of "Change some of them" (`WizardGateChanges`: "Make something stricter", "Make something looser"), drawn under the mode cards. */
  changes?: ReactNode;
  groups: GateGroup[];
  /** Column headers, visually hidden: "Action" and "What it means". */
  actionHeader: string;
  meaningHeader: string;
  /** The advisory-department notice. */
  notice?: string;
  /** "Always refuse them…" and "Ask me every time…". */
  destructive?: ChoiceCardsProps;
  /** An error line under the step, with the field error look. Sets `aria-invalid` and links the message. */
  error?: ReactNode;
}

/** The approval gates step: mode cards, then the gate table in three groups, a notice and the destructive-actions choice. */
export function WizardGates({ mode, changes, groups, actionHeader, meaningHeader, notice, destructive, error }: WizardGatesProps) {
  const base = useId();
  const errorId = `${base}-error`;
  const hasError = hasContent(error);
  return (
    <div className="ds-wizard-gates" role="group" aria-invalid={hasError || undefined} aria-describedby={hasError ? errorId : undefined}>
      <ChoiceCards {...mode} columns={2} />
      {changes}
      {groups.map((group) => (
        <section key={group.id} className="ds-wizard-gates__group">
          <h4 id={`${base}-${group.id}`} className="ds-wizard-subhead">
            {group.title}
          </h4>
          <table aria-labelledby={`${base}-${group.id}`} className="ds-wizard-gates__table">
            <thead className="ds-visually-hidden">
              <tr>
                <th scope="col">{actionHeader}</th>
                <th scope="col">{meaningHeader}</th>
              </tr>
            </thead>
            <tbody>
              {group.rows.map((row) => (
                <tr key={row.id}>
                  <th scope="row">
                    <code>{row.action}</code>
                  </th>
                  <td>{row.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      {notice ? <Banner tone="neutral">{notice}</Banner> : null}
      {destructive ? <ChoiceCards {...destructive} /> : null}
      {hasError ? <WizardFieldError id={errorId}>{error}</WizardFieldError> : null}
    </div>
  );
}

/* ---- Entry cards ---- */

export interface WizardEntry {
  id: string;
  /** The `<h3>`: "Repository 1". */
  title: string;
  /** Button ghost sm "Remove". */
  removeLabel: string;
  onRemove?: () => void;
  /** The fields. */
  children: ReactNode;
}

export interface WizardEntryCardsProps {
  entries: WizardEntry[];
  /** Button quiet "Add a repository", under the last card. */
  addLabel: string;
  onAdd?: () => void;
}

/** One card per entry (a repository, a custom department), never nested, with the add button below. */
export function WizardEntryCards({ entries, addLabel, onAdd }: WizardEntryCardsProps) {
  const base = useId();
  return (
    <div className="ds-wizard-entries">
      {entries.map((entry) => (
        <Card key={entry.id} as="section" aria-labelledby={`${base}-${entry.id}`}>
          <div className="ds-wizard-entries__head">
            <h3 id={`${base}-${entry.id}`} className="ds-wizard-subhead">
              {entry.title}
            </h3>
            <Button variant="ghost" size="sm" onClick={entry.onRemove}>
              {entry.removeLabel}
            </Button>
          </div>
          <div className="ds-wizard-entries__fields">{entry.children}</div>
        </Card>
      ))}
      <div>
        <Button variant="quiet" onClick={onAdd}>
          {addLabel}
        </Button>
      </div>
    </div>
  );
}

/* ---- Asking ---- */

export interface CreateOrgAskingProps {
  /** "The setup has a question". Takes focus. */
  title: string;
  /** The setup's message, already rendered (Markdown). */
  message: ReactNode;
  /** For a yes or no question. */
  yesLabel?: string;
  noLabel?: string;
  onYes?: () => void;
  onNo?: () => void;
  /** "Your reply" (or "Or reply in your own words"). */
  replyLabel: string;
  /** "Enter to send, Shift+Enter for a new line". */
  replyHint: string;
  sendLabel: string;
  value: string;
  onChange: (value: string) => void;
  onSend?: () => void;
  /** A quiet Stop action in the footer at the bottom of the view, where the run puts it, for a setup that can be stopped. Drawn only when both `stopLabel` and `onStop` are set. */
  stopLabel?: string;
  onStop?: () => void;
  /** Shows the Stop button as busy (it ignores clicks) while the setup stops. */
  stopBusy?: boolean;
  /** Extra content between the message and the answers, for example permission cards. */
  children?: ReactNode;
  /** Extra content under the footer, for example the setup's raw output. With `detailsLabel` it sits in a Disclosure. */
  details?: ReactNode;
  detailsLabel?: string;
}

/** The setup asks something: the message, optional Yes and No, and a reply box. Send stays disabled until there is text. */
export function CreateOrgAsking(props: CreateOrgAskingProps) {
  const { title, message, yesLabel, noLabel, onYes, onNo, replyLabel, replyHint, sendLabel, value, onChange, onSend, stopLabel, onStop, stopBusy, children, details, detailsLabel } = props;
  const ref = useFocusOnMount();
  const yesNo = Boolean(yesLabel && noLabel);
  return (
    <section className="ds-wizard-asking">
      <h2 ref={ref} tabIndex={-1} className="ds-wizard__title">
        {title}
      </h2>
      <div className="ds-wizard-asking__message" role="status">
        {message}
      </div>
      {children ? <div className="ds-wizard-asking__slot">{children}</div> : null}
      {yesNo ? (
        <div className="ds-wizard-asking__actions">
          <Button variant="primary" onClick={onYes}>
            {yesLabel}
          </Button>
          <Button variant="quiet" onClick={onNo}>
            {noLabel}
          </Button>
        </div>
      ) : null}
      <FormField label={replyLabel} hint={replyHint}>
        {(control) => (
          <Textarea
            {...control}
            rows={3}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && value.trim()) {
                event.preventDefault();
                onSend?.();
              }
            }}
          />
        )}
      </FormField>
      <div className="ds-wizard__footer">
        <Button variant="quiet" disabled={!value.trim()} onClick={onSend}>
          {sendLabel}
        </Button>
      </div>
      {details ? detailsLabel ? <Disclosure label={detailsLabel}>{details}</Disclosure> : <div className="ds-wizard-asking__details">{details}</div> : null}
      {stopLabel && onStop ? (
        <footer className="ds-wizard__footer">
          <Button variant="quiet" loading={stopBusy} onClick={onStop}>
            {stopLabel}
          </Button>
        </footer>
      ) : null}
    </section>
  );
}

/* ---- Done ---- */

export interface DoneItem {
  id: string;
  tone: 'done' | 'action';
  /** The sentence ("hq created in /Users/sam/acme"). */
  text: string;
  /** The state word, and the mark's accessible name ("Done", "Needs your action"). */
  stateWord: string;
  /** A command in code type under the text ("To install it later, run:"). */
  command?: string;
}

export interface CreateOrgDoneProps {
  /** "{name} is ready". Takes focus. */
  title: string;
  checklistLabel: string;
  items: DoneItem[];
  /** The optional skills step. When unset the section is not drawn. */
  skills?: {
    /** The `<h3>`: "Bring your skills". */
    title: string;
    hint: string;
    importFolderLabel: string;
    importLinkLabel: string;
    /** "3 skills on your account are not connected to this org yet." */
    accountLine?: string;
    connectLabel?: string;
    /** The muted check line. */
    checkLine?: string;
    onImportFolder?: () => void;
    onImportLink?: () => void;
    onConnect?: () => void;
  };
  /** "Open {cosName}". */
  openLabel: string;
  openLoadingLabel?: string;
  opening?: boolean;
  onOpen?: () => void;
  /** "The org could not be added to the app. Its folder is …". */
  openError?: string;
  detailsLabel: string;
  /** The setup's last message. A string is drawn in a code block; a node (for example rendered Markdown) is drawn as given. */
  details?: ReactNode;
}

/** The end of the setup: what was made, the optional skills step, and the one primary that opens the chief of staff. */
export function CreateOrgDone({ title, checklistLabel, items, skills, openLabel, openLoadingLabel, opening, onOpen, openError, detailsLabel, details }: CreateOrgDoneProps) {
  const ref = useFocusOnMount();
  return (
    <section className="ds-wizard-done">
      <h2 ref={ref} tabIndex={-1} className="ds-wizard__title">
        {title}
      </h2>
      <ul aria-label={checklistLabel} className="ds-wizard-done__list">
        {items.map((item) => (
          <li key={item.id}>
            <span role="img" aria-label={item.stateWord} className={cx('ds-wizard-mark', item.tone === 'action' && 'is-action')}>
              <Icon name={item.tone === 'done' ? 'check' : 'alert'} size={20} />
            </span>
            <div className="ds-wizard-done__body">
              <p>{item.text}</p>
              {item.command ? <CodeBlock>{item.command}</CodeBlock> : null}
            </div>
          </li>
        ))}
      </ul>
      {skills ? (
        <section aria-labelledby="ds-done-skills" className="ds-wizard-done__skills">
          <h3 id="ds-done-skills" className="ds-wizard-subhead">
            {skills.title}
          </h3>
          <p className="ds-wizard-summary__note">{skills.hint}</p>
          <div className="ds-wizard-done__buttons">
            <Button variant="quiet" onClick={skills.onImportFolder}>
              {skills.importFolderLabel}
            </Button>
            <Button variant="quiet" onClick={skills.onImportLink}>
              {skills.importLinkLabel}
            </Button>
          </div>
          {skills.accountLine ? (
            <div className="ds-wizard-done__account">
              <p>{skills.accountLine}</p>
              {skills.connectLabel ? (
                <Button variant="quiet" onClick={skills.onConnect}>
                  {skills.connectLabel}
                </Button>
              ) : null}
            </div>
          ) : null}
          {skills.checkLine ? <p className="ds-wizard-summary__note">{skills.checkLine}</p> : null}
        </section>
      ) : null}
      {openError ? (
        <p role="alert" className="ds-wizard-folder__error">
          <Icon name="alert" size={12} /> {openError}
        </p>
      ) : null}
      <div className="ds-wizard__footer">
        <Button variant="primary" loading={opening} onClick={onOpen}>
          {opening && openLoadingLabel ? openLoadingLabel : openLabel}
        </Button>
      </div>
      {details ? <Disclosure label={detailsLabel}>{typeof details === 'string' ? <CodeBlock>{details}</CodeBlock> : details}</Disclosure> : null}
    </section>
  );
}

/* ---- Failed ---- */

export interface CreateOrgFailedProps {
  /** The danger banner over the heading block. */
  bannerText: string;
  /** "The org was not created" or "Created with problems". Takes focus. */
  title: string;
  /** The verbatim message. */
  message: string;
  /** "Your answers are kept until you close this window." */
  keptLine: string;
  /** The answers file path, in code type. */
  answersPath?: string;
  /** "To run it yourself in Terminal: open {folder}, then run:" and the command. */
  runLine?: string;
  command?: string;
  /** Only while the folder is untouched. */
  retryLabel?: string;
  onRetry?: () => void;
  backLabel: string;
  onBack?: () => void;
  detailsLabel: string;
  details?: string;
}

/** The setup failed: a danger banner, a cross mark and heading, the verbatim message, and the way out. */
export function CreateOrgFailed(props: CreateOrgFailedProps) {
  const ref = useFocusOnMount();
  return (
    <section className="ds-wizard-failed">
      <Banner tone="danger" role="alert">
        {props.bannerText}
      </Banner>
      <div className="ds-wizard-failed__head">
        <span role="img" aria-label={props.title} className="ds-wizard-mark is-failed">
          <Icon name="close" size={20} />
        </span>
        <h2 ref={ref} tabIndex={-1} className="ds-wizard__title">
          {props.title}
        </h2>
      </div>
      <CodeBlock>{props.message}</CodeBlock>
      <p>{props.keptLine}</p>
      {props.answersPath ? (
        <p>
          <code>{props.answersPath}</code>
        </p>
      ) : null}
      {props.runLine && props.command ? (
        <>
          <p>{props.runLine}</p>
          <CodeBlock>{props.command}</CodeBlock>
        </>
      ) : null}
      <div className="ds-wizard__footer">
        <Button variant="quiet" onClick={props.onBack}>
          {props.backLabel}
        </Button>
        {props.retryLabel ? (
          <Button variant="primary" onClick={props.onRetry}>
            {props.retryLabel}
          </Button>
        ) : null}
      </div>
      {props.details ? (
        <Disclosure label={props.detailsLabel}>
          <CodeBlock>{props.details}</CodeBlock>
        </Disclosure>
      ) : null}
    </section>
  );
}

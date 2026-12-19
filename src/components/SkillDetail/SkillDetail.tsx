import { useId } from 'react';
import type { ReactNode } from 'react';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Chip } from '../Chip/Chip';
import type { SkillsRowChip } from '../SkillsRow/SkillsRow';
import { Icon } from '../Icon/Icon';
import { Textarea } from '../Textarea/Textarea';
import { FileTree } from '../Tree/Tree';
import type { FileTreeProps } from '../Tree/Tree';
import { cx } from '../_internal/refs';

export interface SkillDetailProps {
  /** The skill name: the page's one `<h1>`. */
  title: string;
  /** Status, source and check chips, in words. */
  chips?: SkillsRowChip[];
  description?: string;
  /** Quiet buttons by kind, with the one primary of the state. */
  actions?: ReactNode;
  /** The sections: `SkillSection`s. */
  children?: ReactNode;
}

/** The skill detail: an `<article>` with the name, chips, description, actions and then sections. */
export function SkillDetail({ title, chips, description, actions, children }: SkillDetailProps) {
  return (
    <article className="ds-skill">
      <h1 className="ds-skill__title">{title}</h1>
      {chips && chips.length > 0 ? (
        <div className="ds-skill__chips">
          {chips.map((chip) => (
            <Chip key={chip.label} tone={chip.tone} icon={chip.icon}>
              {chip.label}
            </Chip>
          ))}
        </div>
      ) : null}
      {description ? <p className="ds-skill__desc">{description}</p> : null}
      {actions ? <div className="ds-skill__actions">{actions}</div> : null}
      {children}
    </article>
  );
}

/** A detail section: an `<h2>` and its content. Subheads inside are `<h3 className="ds-skill__h3">`. */
export function SkillSection({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cx('ds-skill__section', className)}>
      <h2 id={id} className="ds-skill__h2">
        {title}
      </h2>
      {children}
    </section>
  );
}

export interface SkillCheckProps {
  /** While running: "Checking. Reading the skill. This can take a minute. It is not run." Draws the clock and a polite status. */
  runningText?: string;
  /** "What the check found out" and its text. */
  foundHeading?: string;
  found?: ReactNode;
  /** "Findings" and the list. */
  findingsHeading?: string;
  findings?: string[];
  /** "The check reads the skill with your account. It does not run it." */
  reads?: string;
  /** "Run check" or "Run check again". The section's one primary when a check blocks the skill. */
  runLabel: string;
  running?: boolean;
  primary?: boolean;
  onRun?: () => void;
  /** "Allow anyway": opens the confirm dialog. */
  allowLabel?: string;
  onAllow?: () => void;
  /** An error line, `role="alert"`. */
  error?: string;
}

/** The Check section's body. */
export function SkillCheck({ runningText, foundHeading, found, findingsHeading, findings, reads, runLabel, running, primary, onRun, allowLabel, onAllow, error }: SkillCheckProps) {
  return (
    <div className="ds-skill__check">
      {runningText ? (
        <p role="status" className="ds-skill__running">
          <Icon name="clock" size={16} /> {runningText}
        </p>
      ) : null}
      {foundHeading ? (
        <>
          <h3 className="ds-skill__h3">{foundHeading}</h3>
          <p>{found}</p>
        </>
      ) : null}
      {findingsHeading && findings && findings.length > 0 ? (
        <>
          <h3 className="ds-skill__h3">{findingsHeading}</h3>
          <ul>
            {findings.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      ) : null}
      {reads ? <p className="ds-skill__muted">{reads}</p> : null}
      {error ? (
        <p role="alert" className="ds-skill__error">
          <Icon name="alert" size={12} /> {error}
        </p>
      ) : null}
      <div className="ds-skill__row">
        <Button variant={primary ? 'primary' : 'quiet'} loading={running} onClick={onRun}>
          {runLabel}
        </Button>
        {allowLabel ? (
          <Button variant="quiet" onClick={onAllow}>
            {allowLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export interface SkillNeed {
  id: string;
  /** "This skill needs {tools}, which {role} in {org} does not have. It will stop at the step that uses it." */
  text: string;
  actionLabel: string;
  onAction?: () => void;
}

/** The Needs tools plates: one warning banner per role. */
export function SkillNeedsTools({ needs }: { needs: SkillNeed[] }) {
  return (
    <div className="ds-skill__stack">
      {needs.map((need) => (
        <Banner key={need.id} tone="warning" actionLabel={need.actionLabel} onAction={need.onAction}>
          {need.text}
        </Banner>
      ))}
    </div>
  );
}

export interface SkillSuggestion {
  id: string;
  /** The role avatar. Decorative: wrapped in an `aria-hidden` box, so the title carries the name. */
  avatar?: ReactNode;
  /** "Design in Harbor Studio". */
  title: string;
  /** Why it is suggested, in muted small text under the title. */
  reason?: string;
  /** "Connect". */
  actionLabel: string;
  /** Names the button when the label alone is not enough ("Connect to Design in Harbor Studio"). */
  actionAriaLabel?: string;
  onAction?: () => void;
  busy?: boolean;
  disabled?: boolean;
}

export interface SkillSuggestionsProps {
  /** The accessible name of the list ("Suggested for"). */
  label: string;
  suggestions: SkillSuggestion[];
}

/** The "Suggested for" list: avatar, title with a muted reason, and a small quiet button. The avatar and the button sit on the title line. */
export function SkillSuggestions({ label, suggestions }: SkillSuggestionsProps) {
  return (
    <ul aria-label={label} className="ds-skill__suggest">
      {suggestions.map((item) => (
        <li key={item.id} className="ds-skill__suggest-row">
          {item.avatar ? (
            <span aria-hidden="true" className="ds-skill__suggest-avatar">
              {item.avatar}
            </span>
          ) : null}
          <span className="ds-skill__suggest-text">
            <span className="ds-skill__suggest-title">{item.title}</span>
            {item.reason ? <span className="ds-skill__muted">{item.reason}</span> : null}
          </span>
          <span className="ds-skill__suggest-action">
            <Button size="sm" variant="quiet" loading={item.busy} disabled={item.disabled} aria-label={item.actionAriaLabel} onClick={item.onAction}>
              {item.actionLabel}
            </Button>
          </span>
        </li>
      ))}
    </ul>
  );
}

export interface SkillFact {
  id: string;
  label: string;
  value: string;
  code?: boolean;
}

/** A key-value list: `boxed` is the header of SKILL.md, plain is the About list. */
export function SkillFacts({ label, facts, boxed = false }: { label: string; facts: SkillFact[]; boxed?: boolean }) {
  return (
    <dl aria-label={label} className={cx('ds-skill__facts', boxed && 'is-boxed')}>
      {facts.map((fact) => (
        <div key={fact.id} className="ds-skill__fact">
          <dt>{fact.label}</dt>
          <dd className={cx(fact.code && 'is-code')}>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export interface SkillContentProps {
  /** "Show as text". */
  toggleLabel: string;
  /** `true` shows the Markdown source in a code block. */
  asText?: boolean;
  onToggle?: () => void;
  headerLabel: string;
  header?: SkillFact[];
  /** "Only the first part of this skill is shown." or "The content of this skill could not be read." */
  note?: string;
  /** The rendered Markdown (or the text block). */
  children?: ReactNode;
}

/** The Content section's body. */
export function SkillContent({ toggleLabel, asText = false, onToggle, headerLabel, header, note, children }: SkillContentProps) {
  return (
    <div className="ds-skill__stack">
      <div className="ds-skill__row ds-skill__toggle">
        <Button variant="ghost" aria-pressed={asText} onClick={onToggle}>
          {toggleLabel}
        </Button>
      </div>
      {header && header.length > 0 ? <SkillFacts label={headerLabel} facts={header} boxed /> : null}
      {asText ? <pre className="ds-skill__code">{children}</pre> : <div className="ds-skill__body">{children}</div>}
      {note ? <p className="ds-skill__muted">{note}</p> : null}
    </div>
  );
}

export interface SkillFilesProps extends FileTreeProps {
  /** The file view's content, or the prompt. */
  children?: ReactNode;
}

/** The Files section's body: the tree and a polite file view ("Choose a file to read it. Nothing is ever run."). */
export function SkillFiles({ children, ...tree }: SkillFilesProps) {
  return (
    <div className="ds-skill__files">
      <FileTree {...tree} />
      <div aria-live="polite" className="ds-skill__fileview">
        {children}
      </div>
    </div>
  );
}

export interface SkillEditorFile {
  path: string;
  selected?: boolean;
  /** Draws the "Not saved" mark. */
  changed?: boolean;
}

export interface SkillEditorProps {
  /** "Edit {skill}": the `<h1>`. */
  title: string;
  backLabel: string;
  onBack?: () => void;
  /** Hides the editor's own back button (and its row), for an app that draws its own back control. Default false. */
  hideBackButton?: boolean;
  /** Leaving with changes: a warning plate with Keep editing and Leave without saving. */
  leave?: { text: string; keepLabel: string; leaveLabel: string; onKeep?: () => void; onLeave?: () => void };
  filesLabel: string;
  files: SkillEditorFile[];
  onSelectFile?: (path: string) => void;
  notSavedLabel: string;
  /** "Choose a file to edit." while no file is open. */
  chooseText: string;
  /** The open file: its label text ("Text of {path}") and value. */
  textLabel?: string;
  value?: string;
  onChange?: (value: string) => void;
  /** "This file changed on disk since you opened it." and Reload. */
  disk?: { text: string; reloadLabel: string; onReload?: () => void };
  /** The one primary. Enabled only when the text changed. */
  saveLabel: string;
  saving?: boolean;
  saveDisabled?: boolean;
  onSave?: () => void;
  checksHeading: string;
  /** "No problems found in the header." or a list. */
  checks: string[];
  accountHeading: string;
  /** "Meets the account rules." or a list. */
  accountChecks: string[];
  accountNote?: string;
  /** A small danger line right after the text editor (a save that failed). Read out as an alert. */
  error?: string;
  /** Hides the whole checks block, the account checks included. */
  checksHidden?: boolean;
  /** Hides the account heading, its list and `accountNote`. The header checks stay. */
  accountChecksHidden?: boolean;
}

/** The skill editor: files as a list of buttons, a text area in code type, Save as the one primary, and the two checks. */
export function SkillEditor(props: SkillEditorProps) {
  const open = props.files.find((file) => file.selected);
  return (
    <div className="ds-skill ds-skill--editor">
      {props.hideBackButton ? null : (
        <div className="ds-skill__row">
          <Button variant="quiet" leadingIcon={<Icon name="back" size={16} />} onClick={props.onBack}>
            {props.backLabel}
          </Button>
        </div>
      )}
      <h1 className="ds-skill__title">{props.title}</h1>
      {props.leave ? (
        <Banner tone="warning" role="alert">
          {props.leave.text}{' '}
          <Button size="sm" variant="quiet" onClick={props.leave.onKeep}>
            {props.leave.keepLabel}
          </Button>{' '}
          <Button size="sm" variant="primary" onClick={props.leave.onLeave}>
            {props.leave.leaveLabel}
          </Button>
        </Banner>
      ) : null}
      <div className="ds-skill__files">
        <ul aria-label={props.filesLabel} className="ds-skill__filelist">
          {props.files.map((file) => (
            <li key={file.path}>
              <button type="button" aria-current={file.selected ? 'true' : undefined} className={cx('ds-skill__file', file.selected && 'is-selected')} onClick={() => props.onSelectFile?.(file.path)}>
                <span className="ds-skill__path">{file.path}</span>
                {file.changed ? <span className="ds-skill__muted">{props.notSavedLabel}</span> : null}
              </button>
            </li>
          ))}
        </ul>
        <div aria-live="polite" className="ds-skill__fileview">
          {open ? (
            <>
              {props.disk ? (
                <p className="ds-skill__muted">
                  {props.disk.text}{' '}
                  <Button size="sm" variant="quiet" onClick={props.disk.onReload}>
                    {props.disk.reloadLabel}
                  </Button>
                </p>
              ) : null}
              <Textarea aria-label={props.textLabel} className="ds-skill__editor" value={props.value ?? ''} onChange={(event) => props.onChange?.(event.target.value)} />
              {props.error ? (
                <p role="alert" className="ds-skill__error">
                  {props.error}
                </p>
              ) : null}
              <div className="ds-skill__row">
                <Button variant="primary" loading={props.saving} disabled={props.saveDisabled} onClick={props.onSave}>
                  {props.saveLabel}
                </Button>
              </div>
            </>
          ) : (
            <p className="ds-skill__muted">{props.chooseText}</p>
          )}
        </div>
      </div>
      {props.checksHidden ? null : (
      <SkillSection title={props.checksHeading}>
        <ul>
          {props.checks.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        {props.accountChecksHidden ? null : (
          <>
            <h3 className="ds-skill__h3">{props.accountHeading}</h3>
            <ul>
              {props.accountChecks.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {props.accountNote ? <p className="ds-skill__muted">{props.accountNote}</p> : null}
          </>
        )}
      </SkillSection>
      )}
    </div>
  );
}

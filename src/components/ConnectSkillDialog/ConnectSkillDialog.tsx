import type { ReactNode } from 'react';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Dialog } from '../Dialog/Dialog';
import { FormField } from '../FormField/FormField';
import { TextInput } from '../TextInput/TextInput';
import { TriStateTree } from '../Tree/Tree';
import type { TriStateTreeProps } from '../Tree/Tree';

export interface SkillNameClash {
  id: string;
  /** The plate text. */
  text: string;
  useLabel: string;
  copyLabel: string;
  onUse?: () => void;
  onCopy?: () => void;
  /** A muted second line under the text, for example where the existing skill lives ("In Design, Harbor Studio"). */
  where?: string;
  /** A labelled text field between the text and the two buttons, for naming the copy. `error` turns it invalid and is linked to the field. */
  name?: { label: string; value: string; error?: string; onChange: (value: string) => void };
}

export interface SkillConnectFailure {
  id: string;
  /** What went wrong. */
  text: string;
  /** Label of the quiet fix button. */
  actionLabel?: string;
  onAction?: () => void;
  /** Puts the fix button in its loading state while it runs. */
  busy?: boolean;
}

export type SkillNameClashPlateProps = Omit<SkillNameClash, 'id'>;

/** The warning plate for a skill name that is already taken: the text, an optional place line, an optional name field and the two choices. */
export function SkillNameClashPlate({ text, where, name, useLabel, copyLabel, onUse, onCopy }: SkillNameClashPlateProps) {
  return (
    <Banner tone="warning">
      <div className="ds-connect__clash">
        <span>{text}</span>
        {where ? <span className="ds-connect__where">{where}</span> : null}
        {name ? (
          <FormField label={name.label} error={name.error}>
            {(control) => <TextInput size="sm" value={name.value} onChange={(event) => name.onChange(event.target.value)} id={control.id} aria-describedby={control['aria-describedby']} invalid={control.invalid} />}
          </FormField>
        ) : null}
        <div className="ds-connect__clash-actions">
          <Button size="sm" variant="quiet" onClick={onUse}>
            {useLabel}
          </Button>
          <Button size="sm" variant="quiet" onClick={onCopy}>
            {copyLabel}
          </Button>
        </div>
      </div>
    </Banner>
  );
}

export interface ConnectSkillDialogProps {
  open: boolean;
  onClose: () => void;
  /** "Connect {name}". */
  title: string;
  closeLabel: string;
  /** "Choose who gets this skill. Each org gets its own copy, which it can adapt." */
  intro: string;
  /** Search label ("Find an org or role"). The field shows only when it is set: use it with more than a few orgs. */
  searchLabel?: string;
  search?: string;
  onSearchChange?: (value: string) => void;
  /** The tri-state tree. Without orgs, `empty` shows instead. */
  tree: TriStateTreeProps;
  /** "Connect to {connect}, disconnect from {disconnect}" or "No changes yet". Polite. */
  summary: string;
  clashes?: SkillNameClash[];
  /** Failed connects, drawn after the clash plates as alert banners, each with its fix. */
  failures?: SkillConnectFailure[];
  /** A warning before connecting a large skill (a big copy per org), after the failures, with its confirm and cancel actions. Read out as an alert. */
  large?: { text: string; actionLabel: string; onAction?: () => void; cancelLabel?: string; onCancel?: () => void; busy?: boolean };
  /** A muted line at the end of the body. */
  note?: string;
  /** With no org: "Create an org first to connect skills." and the quiet button. */
  empty?: { text: string; actionLabel: string; onAction?: () => void };
  cancelLabel: string;
  applyLabel: string;
  applyDisabled?: boolean;
  applying?: boolean;
  onApply?: () => void;
  inline?: boolean;
}

/** Connect a skill to orgs and roles: a tri-state tree, a summary line and Apply as the dialog's one primary. */
export function ConnectSkillDialog({ open, onClose, title, closeLabel, intro, searchLabel, search, onSearchChange, tree, summary, clashes, failures, large, note, empty, cancelLabel, applyLabel, applyDisabled, applying, onApply, inline }: ConnectSkillDialogProps) {
  let body: ReactNode;
  if (empty) {
    body = (
      <div className="ds-connect__empty">
        <p>{empty.text}</p>
        <Button variant="quiet" onClick={empty.onAction}>
          {empty.actionLabel}
        </Button>
      </div>
    );
  } else {
    body = (
      <>
        {searchLabel ? <TextInput variant="search" aria-label={searchLabel} placeholder={searchLabel} value={search ?? ''} onChange={(event) => onSearchChange?.(event.target.value)} /> : null}
        <TriStateTree {...tree} />
        <p role="status" aria-live="polite" className="ds-connect__summary">
          {summary}
        </p>
        {clashes?.map(({ id, ...clash }) => (
          <SkillNameClashPlate key={id} {...clash} />
        ))}
        {failures?.map((failure) => (
          <Banner key={failure.id} tone="warning" role="alert" actionLabel={failure.actionLabel} onAction={failure.onAction} actionBusy={failure.busy}>
            {failure.text}
          </Banner>
        ))}
        {large ? (
          <Banner tone="warning" role="alert" actionLabel={large.actionLabel} onAction={large.onAction} actionBusy={large.busy} secondaryLabel={large.cancelLabel} onSecondary={large.onCancel}>
            {large.text}
          </Banner>
        ) : null}
        {note ? <p className="ds-connect__note">{note}</p> : null}
      </>
    );
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      closeLabel={closeLabel}
      size="lg"
      inline={inline}
      actions={
        <>
          <Button variant="quiet" onClick={onClose}>
            {cancelLabel}
          </Button>
          {empty ? null : (
            <Button variant="primary" disabled={applyDisabled} loading={applying} onClick={onApply}>
              {applyLabel}
            </Button>
          )}
        </>
      }
    >
      <div className="ds-connect">
        <p className="ds-connect__intro">{intro}</p>
        {body}
      </div>
    </Dialog>
  );
}

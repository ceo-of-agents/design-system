import type { ReactNode } from 'react';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Dialog } from '../Dialog/Dialog';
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
export function ConnectSkillDialog({ open, onClose, title, closeLabel, intro, searchLabel, search, onSearchChange, tree, summary, clashes, empty, cancelLabel, applyLabel, applyDisabled, applying, onApply, inline }: ConnectSkillDialogProps) {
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
        {clashes?.map((clash) => (
          <Banner key={clash.id} tone="warning">
            {clash.text}{' '}
            <Button size="sm" variant="quiet" onClick={clash.onUse}>
              {clash.useLabel}
            </Button>{' '}
            <Button size="sm" variant="quiet" onClick={clash.onCopy}>
              {clash.copyLabel}
            </Button>
          </Banner>
        ))}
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

import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import './named-action.css';

/** A button of a waiting card that the app names. It calls its own `onClick` and never starts the undo window. */
export interface WaitingCardAction {
  id: string;
  /** A verb that says what happens ("Run again"). */
  label: string;
  onClick?: () => void;
  /** Shows the spinner and ignores presses. */
  busy?: boolean;
  /** The label while busy ("Pausing"). */
  busyLabel?: string;
  /** The action leaves the app ("opens in the browser"): an external mark, and the hint in the accessible name. */
  externalHint?: string;
}

/** The label of something that leaves the app: the mark stays on the line of the last word (of its last letters, when that word is long). */
export function ExternalLabel({ label, hint }: { label: string; hint?: string }) {
  const word = label.length - label.lastIndexOf(' ') - 1;
  const cut = label.length - (word > 12 ? 2 : word);
  return (
    <span>
      {label.slice(0, cut)}
      <span className="ds-named-action__tail">
        {label.slice(cut)}
        <Icon name="external-link" size={12} />
      </span>
      {hint ? (
        <>
          {' '}
          <span className="ds-visually-hidden">({hint})</span>
        </>
      ) : null}
    </span>
  );
}

/** A named action as a small quiet button. */
export function NamedButton({ action, describedBy, disabled, onClick }: { action: WaitingCardAction; describedBy: string; disabled?: boolean; onClick?: () => void }) {
  const busyLabel = action.busy ? action.busyLabel : undefined;
  return (
    <Button size="sm" variant="quiet" disabled={disabled} loading={action.busy} leadingIcon={busyLabel ? <></> : undefined} aria-describedby={describedBy} onClick={onClick}>
      {action.externalHint ? <ExternalLabel label={busyLabel || action.label} hint={action.externalHint} /> : busyLabel || action.label}
    </Button>
  );
}

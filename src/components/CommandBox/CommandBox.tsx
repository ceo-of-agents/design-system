import { Button } from '../Button/Button';
import { useCopyFeedback } from '../_internal/useCopyFeedback';

export interface CommandBoxProps {
  /** The command, drawn in code type. */
  command: string;
  copyLabel: string;
  /** Shown after a successful copy ("Copied"). */
  copiedLabel: string;
  /** Shown when copying fails ("Could not copy"). */
  copyFailedLabel: string;
  /** The terminal button ("Open Terminal"). Without it there is no button. */
  terminalLabel?: string;
  onOpenTerminal?: () => void;
  /** Copies the command. Defaults to the clipboard. Return false or throw to show the failure label. */
  onCopy?: (command: string) => boolean | void | Promise<boolean | void>;
}

/** A code block on a soft surface with two text buttons under it. Text buttons, not a copy icon. */
export function CommandBox({ command, copyLabel, copiedLabel, copyFailedLabel, terminalLabel, onOpenTerminal, onCopy }: CommandBoxProps) {
  const { state, copy } = useCopyFeedback();
  const label = state === 'copied' ? copiedLabel : state === 'failed' ? copyFailedLabel : copyLabel;
  return (
    <div className="ds-command-box">
      <pre className="ds-command-box__code">
        <code>{command}</code>
      </pre>
      <div className="ds-command-box__actions">
        <Button size="sm" variant="quiet" onClick={() => copy(() => (onCopy ? onCopy(command) : navigator.clipboard.writeText(command)))}>
          {label}
        </Button>
        {terminalLabel ? (
          <Button size="sm" variant="ghost" onClick={onOpenTerminal}>
            {terminalLabel}
          </Button>
        ) : null}
      </div>
      <span className="ds-visually-hidden" role="status">
        {state === 'idle' ? '' : label}
      </span>
    </div>
  );
}

import type { ReactNode } from 'react';
import { Dialog } from '../Dialog/Dialog';
import type { DialogProps } from '../Dialog/Dialog';
import { MarkdownBody } from '../MarkdownBody/MarkdownBody';

export interface DecisionRecordDialogProps extends Pick<DialogProps, 'open' | 'onClose' | 'initialFocus' | 'fallbackFocus' | 'inline'> {
  /** The record's title. A record with no title shows the word "Decision" alone, never a number. */
  title: ReactNode;
  /** The record's Summary line, first, as its own paragraph. */
  summary?: ReactNode;
  /** The record's body, already rendered as safe Markdown. Its first `<h1>` is not drawn: it is the dialog title. */
  children?: ReactNode;
  /** Accessible name of the close button ("Close"). */
  closeLabel: string;
}

/** One decision record, read only: title, optional summary, the body. No footer, no action; Esc, the scrim and Close all close it. */
export function DecisionRecordDialog({ title, summary, children, closeLabel, ...rest }: DecisionRecordDialogProps) {
  return (
    <Dialog {...rest} title={title} size="lg" closeLabel={closeLabel} className="ds-decision-record">
      {summary ? <p className="ds-decision-record__summary">{summary}</p> : null}
      <MarkdownBody hideFirstHeading>{children}</MarkdownBody>
    </Dialog>
  );
}

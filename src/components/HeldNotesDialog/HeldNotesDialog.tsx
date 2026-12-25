import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode, RefObject, SyntheticEvent } from 'react';
import { tokens } from '../../tokens';
import { Button } from '../Button/Button';
import { Dialog } from '../Dialog/Dialog';
import type { DialogProps } from '../Dialog/Dialog';
import { Disclosure } from '../Disclosure/Disclosure';
import { MarkdownBody } from '../MarkdownBody/MarkdownBody';
import { Skeleton, SkeletonGroup } from '../Skeleton/Skeleton';

/** One note set aside, as the app reads it. */
export interface HeldNote {
  id: string;
  /** The row's label. */
  title: string;
  /** The line under the title ("From Sam, since 12 December"), already composed. */
  meta?: ReactNode;
  /** Where the reading of the text stands. */
  state: 'loading' | 'ready' | 'unreadable' | 'empty';
  /** The text, already rendered as safe Markdown (`ready`). */
  body?: ReactNode;
  /** The text is only the first part of a long note. */
  cut?: boolean;
  /** No longer set aside: `labels.gone` replaces `meta`, a closed row no longer opens, and nothing can be asked. Keep passing `state` and `body` for a row that is open. */
  gone?: boolean;
}

export interface HeldNotesAsk {
  /** The question button ("Ask Maya where it stands"). */
  label: string;
  /** Called once with the note's id; the dialog then closes. */
  onAsk: (id: string) => void;
  /** Why it cannot be asked now. The button stays focusable (`aria-disabled`) with the reason beside it. */
  disabledReason?: string;
}

export interface HeldNotesDialogLabels {
  /** The text could not be read. */
  unreadable: string;
  /** The button that reads it again. */
  retry: string;
  /** The note has no text. */
  empty: string;
  /** Under a text that is only the first part. */
  cut: string;
  /** In place of `meta` for a note no longer set aside. */
  gone: string;
  /** Names the placeholder while the text loads. */
  loading: string;
}

export interface HeldNotesDialogProps extends Pick<DialogProps, 'open' | 'onClose' | 'fallbackFocus' | 'inline'> {
  /** The dialog title. */
  title: ReactNode;
  /** Accessible name of the close button ("Close"). */
  closeLabel: string;
  /** One sentence above the rows. */
  intro: ReactNode;
  /** The notes, drawn in this order. With exactly one when the dialog opens, its row starts open. */
  notes: HeldNote[];
  /** Called whenever a row opens, the one that starts open included: load the text then. */
  onOpenNote?: (id: string) => void;
  /** Called to read an unreadable note again. Without it there is no retry button. */
  onRetry?: (id: string) => void;
  /** The one action of an open row. Leave it out when nothing can be asked (a closed org). */
  ask?: HeldNotesAsk;
  /** Where focus goes after asking (the message box), in place of the opener. */
  focusAfterAsk?: RefObject<HTMLElement | null>;
  labels: HeldNotesDialogLabels;
}

const loadingDelay = parseInt(tokens.motion.delay.spinner.value, 10);

/** Three lines, after a short wait: a text that arrives at once shows no placeholder. */
function LoadingText({ label }: { label: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShown(true), loadingDelay);
    return () => clearTimeout(timer);
  }, []);
  if (!shown) return null;
  return (
    <SkeletonGroup label={label} className="ds-held-notes__loading">
      <Skeleton width="92%" />
      <Skeleton width="80%" />
      <Skeleton width="60%" />
    </SkeletonGroup>
  );
}

/** A button that goes away while it has focus (the note is gone, the retry is running) hands it to the row's summary. */
function useKeepFocus(row: RefObject<HTMLDetailsElement | null>) {
  const button = useRef<HTMLButtonElement | null>(null);
  return useCallback(
    (node: HTMLButtonElement | null) => {
      // Called with null before the button leaves the page, while it still has focus.
      if (!node && button.current && document.activeElement === button.current) {
        row.current?.querySelector<HTMLElement>(':scope > summary')?.focus();
      }
      button.current = node;
    },
    [row],
  );
}

interface HeldRowProps extends Pick<HeldNotesDialogProps, 'onOpenNote' | 'onRetry' | 'ask' | 'labels'> {
  note: HeldNote;
  startsOpen: boolean;
  onAsk: (id: string) => void;
}

function HeldRow({ note, startsOpen: initial, onOpenNote, onRetry, ask, labels, onAsk }: HeldRowProps) {
  const titleId = useId();
  const reasonId = useId();
  const [startsOpen] = useState(initial);
  const [open, setOpen] = useState(initial);
  const wasOpen = useRef(initial);
  const told = useRef(false);
  const details = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (!startsOpen || told.current) return;
    told.current = true;
    onOpenNote?.(note.id);
  }, [startsOpen, note.id, onOpenNote]);

  const handleToggle = (event: SyntheticEvent<HTMLDetailsElement>) => {
    if (event.target !== event.currentTarget) return;
    const now = event.currentTarget.open;
    setOpen(now);
    if (now && !wasOpen.current) onOpenNote?.(note.id);
    wasOpen.current = now;
  };

  const askRef = useKeepFocus(details);
  const retryRef = useKeepFocus(details);

  const reason = ask?.disabledReason;

  return (
    <Disclosure
      ref={details}
      className="ds-held-notes__row"
      open={startsOpen || undefined}
      onToggle={handleToggle}
      locked={note.gone}
      label={<span id={titleId}>{note.title}</span>}
      description={note.gone ? labels.gone : note.meta}
    >
      {ask && !note.gone ? (
        <div className="ds-held-notes__ask">
          <Button
            ref={askRef}
            size="sm"
            aria-disabled={reason ? true : undefined}
            aria-describedby={reason ? `${titleId} ${reasonId}` : titleId}
            onClick={() => onAsk(note.id)}
          >
            {ask.label}
          </Button>
          {reason ? (
            <span id={reasonId} className="ds-held-notes__reason">
              {reason}
            </span>
          ) : null}
        </div>
      ) : null}
      {note.state === 'loading' && open ? <LoadingText label={labels.loading} /> : null}
      {note.state === 'unreadable' ? (
        <div className="ds-held-notes__unreadable">
          <p className="ds-held-notes__note">{labels.unreadable}</p>
          {onRetry ? (
            <Button ref={retryRef} size="sm" aria-describedby={titleId} onClick={() => onRetry(note.id)}>
              {labels.retry}
            </Button>
          ) : null}
        </div>
      ) : null}
      {note.state === 'empty' ? <p className="ds-held-notes__note">{labels.empty}</p> : null}
      {note.state === 'ready' ? (
        <>
          <MarkdownBody>{note.body}</MarkdownBody>
          {note.cut ? <p className="ds-held-notes__note">{labels.cut}</p> : null}
        </>
      ) : null}
    </Disclosure>
  );
}

interface HeldListProps extends Pick<HeldNotesDialogProps, 'notes' | 'onOpenNote' | 'onRetry' | 'ask' | 'labels'> {
  onAsk: (id: string) => void;
}

/** The rows of one opening of the dialog: it is remounted each time, so every opening starts fresh. */
function HeldList({ notes, ...rest }: HeldListProps) {
  const [single] = useState(() => (notes.length === 1 ? notes[0]?.id : undefined));
  return (
    <div className="ds-held-notes__list">
      {notes.map((note) => (
        <HeldRow key={note.id} {...rest} note={note} startsOpen={note.id === single} />
      ))}
    </div>
  );
}

/**
 * The notes set aside for later, read only: a sentence, then one disclosure per note with its text. The one action asks
 * about a note and closes the dialog. No footer; Esc, the scrim and Close close it.
 */
export function HeldNotesDialog({ open, onClose, title, closeLabel, intro, notes, onOpenNote, onRetry, ask, focusAfterAsk, labels, ...rest }: HeldNotesDialogProps) {
  const [opening, setOpening] = useState({ open, count: 0 });
  if (opening.open !== open) setOpening({ open, count: open ? opening.count + 1 : opening.count });

  const surface = useRef<HTMLDivElement>(null);
  const asked = useRef(false);
  useLayoutEffect(() => {
    if (open) asked.current = false;
  }, [open]);

  // Read by the dialog when it opens and when it closes, so both are looked up at that moment.
  const firstRow = useMemo(
    () => ({
      get current() {
        return surface.current?.querySelector<HTMLElement>('.ds-held-notes__row > summary') ?? null;
      },
    }),
    [],
  );
  const afterAsk = useMemo(
    () => ({
      get current() {
        return asked.current ? (focusAfterAsk?.current ?? null) : null;
      },
    }),
    [focusAfterAsk],
  );

  // If the app takes away the row that had focus, keep focus in the dialog, where Escape and Tab still work.
  useLayoutEffect(() => {
    if (!open || rest.inline || !surface.current || document.activeElement !== document.body) return;
    (firstRow.current ?? surface.current.querySelector<HTMLElement>('.ds-dialog__close'))?.focus();
  }, [notes, open, rest.inline, firstRow]);

  const handleAsk = (id: string) => {
    if (!ask || ask.disabledReason || asked.current) return;
    asked.current = true;
    ask.onAsk(id);
    onClose();
  };

  return (
    <Dialog
      {...rest}
      ref={surface}
      open={open}
      onClose={onClose}
      title={title}
      size="lg"
      closeLabel={closeLabel}
      initialFocus={firstRow}
      returnFocus={afterAsk}
      className="ds-held-notes"
    >
      <p className="ds-held-notes__intro">{intro}</p>
      <HeldList key={opening.count} notes={notes} onOpenNote={onOpenNote} onRetry={onRetry} ask={ask} labels={labels} onAsk={handleAsk} />
    </Dialog>
  );
}

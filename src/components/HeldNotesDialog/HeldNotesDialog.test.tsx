import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { expectNoA11yViolations } from '../_internal/axe';
import { InboxBanner } from '../ChatThread/ChatParts';
import { HeldNotesDialog } from './HeldNotesDialog';
import type { HeldNote, HeldNotesDialogProps } from './HeldNotesDialog';

const labels = {
  unreadable: 'This note could not be read.',
  retry: 'Try again',
  empty: 'This note has no text.',
  cut: 'Only the first part is shown.',
  gone: 'No longer set aside',
  loading: 'Loading the note',
};

const note = (id: string, extra: Partial<HeldNote> = {}): HeldNote => ({ id, title: `Note ${id}`, meta: `From ${id}`, state: 'ready', body: <p>{`Text of ${id}`}</p>, ...extra });

const onAsk = vi.fn();
const base: HeldNotesDialogProps = {
  open: true,
  onClose: () => undefined,
  title: 'Set aside for later',
  closeLabel: 'Close',
  intro: 'Notes left for Sam to pick up later.',
  notes: [note('one')],
  ask: { label: 'Ask Sam where it stands', onAsk },
  labels,
};
const view = (props: Partial<HeldNotesDialogProps> = {}) => <HeldNotesDialog {...base} {...props} />;

beforeEach(() => onAsk.mockReset());

const rows = () => Array.from(document.querySelectorAll('details'));
const row = (i: number) => rows()[i] as HTMLDetailsElement;
const summary = (i: number) => row(i).querySelector('summary') as HTMLElement;
const askIn = (i: number) => within(row(i)).getByRole('button', { name: 'Ask Sam where it stands' });

/** The app's side: the held line, the message box, and the dialog. */
function App({ props = {}, lineGoes = false }: { props?: Partial<HeldNotesDialogProps>; lineGoes?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  return (
    <>
      {lineGoes && open ? null : <InboxBanner held text="Set aside for later: Note one" onOpen={() => setOpen(true)} />}
      <textarea ref={box} aria-label="Message Sam" />
      <HeldNotesDialog {...base} fallbackFocus={box} focusAfterAsk={box} {...props} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
const line = () => screen.getByRole('button', { name: 'Set aside for later: Note one' });
const openFromLine = async (user: ReturnType<typeof userEvent.setup>) => user.click(line());
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

describe('HeldNotesDialog', () => {
  it('is a read-only large dialog with the intro, a close button and no footer or filled button', async () => {
    render(view());
    const dialog = screen.getByRole('dialog', { name: 'Set aside for later' });
    expect(dialog).toHaveClass('ds-dialog--lg', 'ds-held-notes');
    expect(within(dialog).getByText('Notes left for Sam to pick up later.')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(dialog.querySelector('.ds-dialog__actions, .ds-button--primary, .ds-button--danger')).toBeNull();
    await expectNoA11yViolations(document.body);
  });

  it('draws one note open, with the question first and then the text, and tells the app to load it', () => {
    const onOpenNote = vi.fn();
    render(view({ onOpenNote }));
    expect(row(0).open).toBe(true);
    expect(onOpenNote).toHaveBeenCalledTimes(1);
    expect(onOpenNote).toHaveBeenCalledWith('one');
    expect(askIn(0).compareDocumentPosition(screen.getByText('Text of one')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(askIn(0)).toHaveClass('ds-button--quiet');
    expect(askIn(0)).toHaveAccessibleDescription('Note one');
    expect(summary(0)).toHaveTextContent('Note oneFrom one');
  });

  it('draws several notes closed, in the order given, and each opens on its own', async () => {
    const onOpenNote = vi.fn();
    const user = userEvent.setup();
    render(view({ notes: [note('b'), note('a'), note('c')], onOpenNote }));
    expect(rows().map((r) => r.querySelector('summary')?.textContent)).toEqual(['Note bFrom b', 'Note aFrom a', 'Note cFrom c']);
    expect(rows().map((r) => r.open)).toEqual([false, false, false]);
    expect(onOpenNote).not.toHaveBeenCalled();
    await user.click(summary(1));
    await user.click(summary(2));
    await waitFor(() => expect(onOpenNote.mock.calls).toEqual([['a'], ['c']]));
    expect(rows().map((r) => r.open)).toEqual([false, true, true]);
    await user.click(summary(1));
    await waitFor(() => expect(row(1).open).toBe(false));
    await user.click(summary(1));
    await waitFor(() => expect(onOpenNote.mock.calls).toEqual([['a'], ['c'], ['a']]));
  });

  it('adds a note that arrives as a closed row at the end and leaves the others', async () => {
    const onOpenNote = vi.fn();
    const { rerender } = render(view({ onOpenNote }));
    rerender(view({ notes: [note('one'), note('two')], onOpenNote }));
    expect(rows().map((r) => r.open)).toEqual([true, false]);
    expect(onOpenNote).toHaveBeenCalledTimes(1);
  });

  it('starts fresh when it opens again', async () => {
    const onOpenNote = vi.fn();
    const user = userEvent.setup();
    render(<App props={{ notes: [note('one'), note('two')], onOpenNote }} />);
    await openFromLine(user);
    await user.click(summary(1));
    await waitFor(() => expect(row(1).open).toBe(true));
    await user.keyboard('{Escape}');
    await openFromLine(user);
    expect(rows().map((r) => r.open)).toEqual([false, false]);
  });

  describe('keyboard', () => {
    it('starts on the first summary, tabs through the open row and wraps, and Escape goes back to the line', async () => {
      const user = userEvent.setup();
      render(<App />);
      line().focus();
      await user.keyboard('{Enter}');
      expect(summary(0)).toHaveFocus();
      await user.tab();
      expect(askIn(0)).toHaveFocus();
      await user.tab();
      expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
      await user.tab();
      expect(summary(0)).toHaveFocus();
      await user.keyboard('{Escape}');
      await closed();
      expect(line()).toHaveFocus();
    });

    it('goes to the fallback when the line is gone', async () => {
      const user = userEvent.setup();
      render(<App lineGoes />);
      await openFromLine(user);
      await user.keyboard('{Escape}');
      expect(screen.getByRole('textbox')).toHaveFocus();
    });

    it('asks once, closes, and ends on the message box, not on the line', async () => {
      const user = userEvent.setup();
      render(<App />);
      await openFromLine(user);
      askIn(0).focus();
      await user.keyboard('{Enter}');
      await closed();
      expect(onAsk).toHaveBeenCalledTimes(1);
      expect(onAsk).toHaveBeenCalledWith('one');
      expect(screen.getByRole('textbox')).toHaveFocus();
      // The next opening closes to the line again.
      await openFromLine(user);
      await user.keyboard('{Escape}');
      expect(line()).toHaveFocus();
    });

    it('asks only once when pressed again while it closes', () => {
      const onClose = vi.fn();
      render(view({ onClose }));
      fireEvent.click(askIn(0));
      fireEvent.click(askIn(0));
      expect(onAsk).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('without focusAfterAsk goes back to the opener', async () => {
      const user = userEvent.setup();
      render(<App props={{ focusAfterAsk: undefined }} />);
      await openFromLine(user);
      await user.click(askIn(0));
      expect(line()).toHaveFocus();
    });
  });

  it('keeps a disabled question focusable, with its reason beside it and in its description', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(view({ onClose, ask: { label: 'Ask Sam where it stands', onAsk, disabledReason: 'Sign in again.' } }));
    expect(askIn(0)).toHaveAttribute('aria-disabled', 'true');
    expect(askIn(0)).not.toBeDisabled();
    expect(askIn(0)).toHaveAccessibleDescription('Note one Sign in again.');
    expect(screen.getByText('Sign in again.')).toBeVisible();
    await user.click(askIn(0));
    await user.keyboard('{Enter}');
    expect(askIn(0)).toHaveFocus();
    expect(onAsk).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    await expectNoA11yViolations(document.body);
  });

  it('has no question without ask (a closed org)', () => {
    render(view({ ask: undefined }));
    expect(within(row(0)).queryByRole('button')).toBeNull();
    expect(screen.getByText('Text of one')).toBeInTheDocument();
  });

  it('shows nothing for 300 ms while loading, then a named skeleton of three lines', () => {
    vi.useFakeTimers();
    try {
      render(view({ notes: [note('one', { state: 'loading', body: undefined })] }));
      act(() => void vi.advanceTimersByTime(299));
      expect(screen.queryByRole('group', { name: 'Loading the note' })).toBeNull();
      act(() => void vi.advanceTimersByTime(1));
      const loading = screen.getByRole('group', { name: 'Loading the note' });
      expect(loading.querySelectorAll('.ds-skeleton')).toHaveLength(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it('counts the wait from the moment a closed row is opened', () => {
    vi.useFakeTimers();
    try {
      render(view({ notes: [note('one', { state: 'loading' }), note('two')] }));
      act(() => void vi.advanceTimersByTime(1000));
      expect(screen.queryByRole('group', { name: 'Loading the note' })).toBeNull();
      act(() => {
        row(0).open = true;
        row(0).dispatchEvent(new Event('toggle'));
      });
      expect(screen.queryByRole('group', { name: 'Loading the note' })).toBeNull();
      act(() => void vi.advanceTimersByTime(300));
      expect(screen.getByRole('group', { name: 'Loading the note' })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('draws the unreadable, empty and cut states', async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(view({ onRetry, notes: [note('one', { state: 'unreadable' })] }));
    expect(screen.getByText(labels.unreadable)).toBeInTheDocument();
    expect(askIn(0)).toBeInTheDocument();
    const retry = screen.getByRole('button', { name: 'Try again' });
    expect(retry).toHaveClass('ds-button--quiet');
    expect(retry).toHaveAccessibleDescription('Note one');
    await user.click(retry);
    expect(onRetry).toHaveBeenCalledWith('one');
    rerender(view({ notes: [note('one', { state: 'empty' })] }));
    expect(screen.getByText(labels.empty)).toBeInTheDocument();
    expect(screen.queryByText('Text of one')).toBeNull();
    rerender(view({ notes: [note('one', { cut: true })] }));
    const text = screen.getByText('Text of one');
    expect(text.closest('.ds-markdown')).not.toBeNull();
    expect(text.compareDocumentPosition(screen.getByText(labels.cut)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await expectNoA11yViolations(document.body);
  });

  it('locks a note that is gone: the gone words, no question, and it does not open', async () => {
    const user = userEvent.setup();
    render(view({ notes: [note('one', { gone: true }), note('two')] }));
    expect(summary(0)).toHaveTextContent(`Note one${labels.gone}`);
    expect(screen.queryByText('From one')).toBeNull();
    expect(summary(0)).toHaveAttribute('aria-disabled', 'true');
    expect(within(row(0)).queryByRole('button')).toBeNull();
    expect(summary(0)).toHaveFocus();
    await user.click(summary(0));
    expect(row(0).open).toBe(false);
    await expectNoA11yViolations(document.body);
  });

  it('keeps the text of a note that goes while open, until it is closed, and moves focus off the question', async () => {
    const user = userEvent.setup();
    const { rerender } = render(view());
    askIn(0).focus();
    rerender(view({ notes: [note('one', { gone: true })] }));
    expect(row(0).open).toBe(true);
    expect(screen.getByText('Text of one')).toBeInTheDocument();
    expect(within(row(0)).queryByRole('button')).toBeNull();
    expect(summary(0)).toHaveFocus();
    await expectNoA11yViolations(document.body);
    await user.click(summary(0));
    await waitFor(() => expect(summary(0)).toHaveAttribute('aria-disabled', 'true'));
    await user.click(summary(0));
    expect(row(0).open).toBe(false);
  });

  it('moves focus to the summary when the retry button goes because it is loading again', () => {
    const { rerender } = render(view({ onRetry: vi.fn(), notes: [note('one', { state: 'unreadable' })] }));
    screen.getByRole('button', { name: 'Try again' }).focus();
    rerender(view({ onRetry: vi.fn(), notes: [note('one', { state: 'loading' })] }));
    expect(summary(0)).toHaveFocus();
  });

  it('with no note shows only the intro and starts on Close', async () => {
    const user = userEvent.setup();
    render(<App props={{ notes: [] }} />);
    await openFromLine(user);
    expect(rows()).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('keeps focus in the dialog if the app takes the focused row away', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { rerender } = render(view({ onClose }));
    expect(summary(0)).toHaveFocus();
    rerender(view({ onClose, notes: [] }));
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});

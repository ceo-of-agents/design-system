import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { Button } from '../Button/Button';
import { expectNoA11yViolations } from '../_internal/axe';
import { ConfirmDialog, Dialog } from './Dialog';

function FormHost({ onClose, dismissOnScrim, closeLabel }: { onClose?: () => void; dismissOnScrim?: boolean; closeLabel?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div data-testid="app">
      <button type="button" onClick={() => setOpen(true)}>
        Change look
      </button>
      <Dialog
        open={open}
        onClose={() => {
          onClose?.();
          setOpen(false);
        }}
        title="Change look"
        size="lg"
        closeLabel={closeLabel}
        dismissOnScrim={dismissOnScrim}
        actions={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary">Save look</Button>
          </>
        }
      >
        <label>
          Name
          <input />
        </label>
        <label>
          Colour
          <input />
        </label>
      </Dialog>
    </div>
  );
}
const dialog = () => screen.queryByRole('dialog');
const open = async (user: ReturnType<typeof userEvent.setup>, name = 'Change look') => user.click(screen.getByRole('button', { name }));

describe('Dialog', () => {
  it('renders nothing while closed and a labelled modal dialog while open', async () => {
    const user = userEvent.setup();
    render(<FormHost />);
    expect(dialog()).not.toBeInTheDocument();
    await open(user);
    const surface = dialog()!;
    expect(surface).toHaveAttribute('aria-modal', 'true');
    expect(surface).toHaveAccessibleName('Change look');
    expect(surface).toHaveClass('ds-dialog', 'ds-dialog--lg');
    expect(surface.getAttribute('aria-describedby')).toBe(surface.querySelector('.ds-dialog__body')!.id);
    expect(surface.parentElement).toHaveClass('ds-scrim');
    expect(surface.closest('[data-testid="app"]')).toBeNull(); // portal on body
  });

  it('makes the rest of the page inert while open and restores it after', async () => {
    const user = userEvent.setup();
    const { container } = render(<FormHost />);
    await open(user);
    expect(container).toHaveAttribute('inert');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(dialog()).not.toBeInTheDocument());
    expect(container).not.toHaveAttribute('inert');
  });

  it('focuses the first field of a form, and the close button for read-only content', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<FormHost />);
    await open(user);
    expect(screen.getByLabelText('Name')).toHaveFocus();
    unmount();
    render(
      <>
        <button type="button">Running work</button>
        <Dialog open onClose={() => undefined} title="Running work" closeLabel="Close">
          <p>Two chats are running.</p>
        </Dialog>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('traps Tab and Shift+Tab inside', async () => {
    const user = userEvent.setup();
    render(<FormHost closeLabel="Close" />);
    await open(user);
    const names = ['Close', 'Name', 'Colour', 'Cancel', 'Save look'];
    const focused = () => (document.activeElement as HTMLElement).getAttribute('aria-label') ?? (document.activeElement as HTMLInputElement).labels?.[0]?.firstChild?.textContent ?? document.activeElement?.textContent;
    expect(focused()).toBe('Name');
    await user.tab();
    await user.tab();
    await user.tab();
    expect(focused()).toBe('Save look');
    await user.tab();
    expect(focused()).toBe(names[0]);
    await user.tab({ shift: true });
    expect(focused()).toBe('Save look');
  });

  it('closes on Escape and returns focus to the control that opened it', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<FormHost onClose={onClose} />);
    await open(user);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(dialog()).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Change look' })).toHaveFocus();
  });

  it('closes on a scrim click, but not on a press that starts inside', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<FormHost onClose={onClose} />);
    await open(user);
    const scrim = dialog()!.parentElement!;
    fireEvent.mouseDown(dialog()!);
    fireEvent.click(scrim);
    expect(onClose).not.toHaveBeenCalled();
    await user.click(dialog()!);
    expect(onClose).not.toHaveBeenCalled();
    await user.click(scrim);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('ignores the scrim when dismissOnScrim is false', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<FormHost onClose={onClose} dismissOnScrim={false} />);
    await open(user);
    await user.click(dialog()!.parentElement!);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('shows a close button in the head when given a label', async () => {
    const user = userEvent.setup();
    render(<FormHost closeLabel="Close" />);
    await open(user);
    expect(screen.getByRole('button', { name: 'Close' })).toHaveClass('ds-icon-button--sm');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(dialog()).not.toBeInTheDocument());
  });

  it('gives focus to the fallback when the opener is gone', async () => {
    function Host() {
      const [show, setShow] = useState(true);
      const [isOpen, setOpen] = useState(false);
      const next = useRef<HTMLButtonElement>(null);
      return (
        <div>
          {show ? (
            <button type="button" onClick={() => setOpen(true)}>
              Tab one
            </button>
          ) : null}
          <button type="button" ref={next}>
            Composer
          </button>
          <Dialog open={isOpen} onClose={() => setOpen(false)} title="Close tab?" fallbackFocus={next} actions={<Button onClick={() => { setShow(false); setOpen(false); }}>Close tab</Button>} />
        </div>
      );
    }
    const user = userEvent.setup();
    render(<Host />);
    await user.click(screen.getByRole('button', { name: 'Tab one' }));
    await user.click(screen.getByRole('button', { name: 'Close tab' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Composer' })).toHaveFocus());
  });

  it('draws in place with inline: no portal, no modal, no inert', () => {
    render(
      <div data-testid="grid">
        <Dialog inline open onClose={() => undefined} title="Inline">
          <p>Body</p>
        </Dialog>
      </div>,
    );
    expect(screen.getByTestId('grid')).not.toHaveAttribute('inert');
    expect(dialog()).not.toHaveAttribute('aria-modal');
    expect(dialog()!.parentElement).toHaveClass('ds-scrim--inline');
  });

  it('shows the danger banner above the actions when there is an error', () => {
    render(
      <Dialog inline open onClose={() => undefined} title="Import" error="Could not read the file." errorActionLabel="Try again" actions={<Button variant="primary">Import</Button>}>
        <p>Body</p>
      </Dialog>,
    );
    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('ds-banner--danger');
    const actions = document.querySelector('.ds-dialog__actions')!;
    expect(alert.compareDocumentPosition(actions) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(dialog()).toBeInTheDocument();
  });

  it('has no detectable accessibility violations', async () => {
    const user = userEvent.setup();
    render(<FormHost closeLabel="Close" />);
    await open(user);
    await expectNoA11yViolations(dialog()!);
  });
});

function Confirm(props: Partial<React.ComponentProps<typeof ConfirmDialog>>) {
  return (
    <ConfirmDialog
      open
      variant="destructive"
      title="Close Nora’s chat"
      confirmLabel="Stop and close"
      cancelLabel="Keep waiting"
      onConfirm={() => undefined}
      onCancel={() => undefined}
      {...props}
    >
      Nora is still working. Closing the chat stops that work.
    </ConfirmDialog>
  );
}

describe('ConfirmDialog', () => {
  it('is an alertdialog; the destructive variant puts focus on Cancel and uses row actions and the danger button', () => {
    render(<Confirm />);
    const alertdialog = screen.getByRole('alertdialog', { name: 'Close Nora’s chat' });
    expect(alertdialog).toHaveAttribute('aria-modal', 'true');
    expect(alertdialog).toHaveAccessibleDescription('Nora is still working. Closing the chat stops that work.');
    expect(screen.getByRole('button', { name: 'Keep waiting' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Keep waiting' })).toHaveClass('ds-button--ghost');
    expect(screen.getByRole('button', { name: 'Stop and close' })).toHaveClass('ds-button--danger');
    expect(document.querySelector('.ds-dialog__actions')).toHaveClass('ds-dialog__actions--row');
  });

  it('the choice variant stacks block buttons and focuses the primary', () => {
    const onAlternative = vi.fn();
    render(
      <Confirm variant="choice" title="Close the chat with Ivo?" confirmLabel="Hand over" alternativeLabel="Close without handover" onAlternative={onAlternative} cancelLabel="Cancel">
        Ivo has open work.
      </Confirm>,
    );
    const primary = screen.getByRole('button', { name: 'Hand over' });
    expect(primary).toHaveFocus();
    expect(primary).toHaveClass('ds-button--primary', 'ds-button--block');
    expect(screen.getByRole('button', { name: 'Close without handover' })).toHaveClass('ds-button--quiet', 'ds-button--block');
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveClass('ds-button--ghost', 'ds-button--block');
    const actions = document.querySelector('.ds-dialog__actions')!;
    expect(actions).not.toHaveClass('ds-dialog__actions--row');
    expect(Array.from(actions.querySelectorAll('button')).map((b) => b.textContent)).toEqual(['Hand over', 'Close without handover', 'Cancel']);
  });

  it('the command variant shows the command in code style and focuses Run', () => {
    render(
      <Confirm variant="command" title="Run this command as you?" command="npm run build" confirmLabel="Run" cancelLabel="Cancel">
        The agent wants to run:
      </Confirm>,
    );
    expect(document.querySelector('pre.ds-dialog__command')).toHaveTextContent('npm run build');
    expect(screen.getByRole('button', { name: 'Run' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Run' })).toHaveClass('ds-button--primary');
  });

  it('Escape equals Cancel; a scrim click closes only a non-destructive confirmation', async () => {
    const onCancel = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<Confirm onCancel={onCancel} />);
    await user.click(screen.getByRole('alertdialog').parentElement!);
    expect(onCancel).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
    rerender(<Confirm onCancel={onCancel} variant="command" title="Run?" command="ls" confirmLabel="Run" cancelLabel="Cancel" />);
    await user.click(screen.getByRole('alertdialog').parentElement!);
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('the busy state shows the confirm button loading and keeps Cancel enabled', () => {
    render(<Confirm busy />);
    expect(screen.getByRole('button', { name: 'Stop and close' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: 'Keep waiting' })).toBeEnabled();
  });

  it('can lock Cancel and Escape when the act cannot be stopped', async () => {
    const onCancel = vi.fn();
    const user = userEvent.setup();
    render(<Confirm busy cancelDisabled onCancel={onCancel} />);
    expect(screen.getByRole('button', { name: 'Keep waiting' })).toBeDisabled();
    act(() => screen.getByRole('alertdialog').focus());
    await user.keyboard('{Escape}');
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('the error state keeps the dialog open with a danger banner above the actions', () => {
    render(<Confirm error="Could not stop the chat." errorActionLabel="Try again" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not stop the chat.');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('has no detectable accessibility violations', async () => {
    render(<Confirm />);
    await expectNoA11yViolations(screen.getByRole('alertdialog'));
  });
});

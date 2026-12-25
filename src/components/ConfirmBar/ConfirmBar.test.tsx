import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expectNoA11yViolations } from '../_internal/axe';
import { ConfirmBar } from './ConfirmBar';

function Host({ onConfirm = () => undefined, onCancel = () => undefined, confirmVariant }: { onConfirm?: () => void; onCancel?: () => void; confirmVariant?: 'primary' | 'quiet' }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Auto mode
      </button>
      {open ? (
        <ConfirmBar
          question="Switch to Auto mode?"
          confirmLabel="Switch to Auto mode"
          cancelLabel="Cancel"
          confirmVariant={confirmVariant}
          onConfirm={() => {
            onConfirm();
            setOpen(false);
          }}
          onCancel={() => {
            onCancel();
            setOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}

describe('ConfirmBar', () => {
  it('is a group named by its question, with cancel ghost and confirm quiet by default', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await user.click(screen.getByRole('button', { name: 'Auto mode' }));
    const group = screen.getByRole('group', { name: 'Switch to Auto mode?' });
    expect(group).toHaveClass('ds-confirm-bar');
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveClass('ds-button--ghost', 'ds-button--sm');
    expect(screen.getByRole('button', { name: 'Switch to Auto mode' })).toHaveClass('ds-button--quiet', 'ds-button--sm');
  });

  it('can be an alertdialog named by its text, for a bar that stops running work', () => {
    render(<ConfirmBar role="alertdialog" question="This stops what the agent is doing." confirmLabel="Stop and withdraw" cancelLabel="Keep waiting" onConfirm={() => undefined} onCancel={() => undefined} />);
    expect(screen.getByRole('alertdialog', { name: 'This stops what the agent is doing.' })).toHaveClass('ds-confirm-bar');
  });

  it('can make the confirm button primary where the view has no other filled button', async () => {
    const user = userEvent.setup();
    render(<Host confirmVariant="primary" />);
    await user.click(screen.getByRole('button', { name: 'Auto mode' }));
    expect(screen.getByRole('button', { name: 'Switch to Auto mode' })).toHaveClass('ds-button--primary');
  });

  it('moves focus to Cancel on open', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await user.click(screen.getByRole('button', { name: 'Auto mode' }));
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('keeps the order text, cancel, confirm, with the buttons grouped after the text', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await user.click(screen.getByRole('button', { name: 'Auto mode' }));
    const group = screen.getByRole('group', { name: 'Switch to Auto mode?' });
    const [text, actions] = [...group.children];
    expect(group.children).toHaveLength(2);
    expect(text).toHaveClass('ds-confirm-bar__text');
    expect(actions).toHaveClass('ds-confirm-bar__actions');
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    const confirm = screen.getByRole('button', { name: 'Switch to Auto mode' });
    expect([...actions!.children]).toEqual([cancel, confirm]);
    expect(cancel).toHaveFocus();
    await user.tab();
    expect(confirm).toHaveFocus();
    await user.tab({ shift: true });
    expect(cancel).toHaveFocus();
  });

  it('cancels on Escape and returns focus to the control that opened it', async () => {
    const onCancel = vi.fn();
    const user = userEvent.setup();
    render(<Host onCancel={onCancel} />);
    await user.click(screen.getByRole('button', { name: 'Auto mode' }));
    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Auto mode' })).toHaveFocus();
  });

  it('confirming returns focus to the same place', async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(<Host onConfirm={onConfirm} />);
    await user.click(screen.getByRole('button', { name: 'Auto mode' }));
    await user.click(screen.getByRole('button', { name: 'Switch to Auto mode' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('button', { name: 'Auto mode' })).toHaveFocus();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<ConfirmBar autoFocus={false} question="Stop and replace?" confirmLabel="Stop and replace" cancelLabel="Keep waiting" onConfirm={() => undefined} onCancel={() => undefined} />);
    await expectNoA11yViolations(container);
  });
});

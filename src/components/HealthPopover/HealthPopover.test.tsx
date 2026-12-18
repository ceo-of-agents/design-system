import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HealthPopover } from './HealthPopover';
import type { HealthPopoverProps } from './HealthPopover';

const props = (over: Partial<HealthPopoverProps> = {}): HealthPopoverProps => ({
  state: 'sync',
  label: 'Needs sync',
  name: 'Workspace health: Needs sync',
  lead: 'Needs sync: 1 change here is not on GitHub yet.',
  syncLines: ['1 change here not on GitHub yet', 'Last synced 5 min ago'],
  ...over,
});

describe('HealthPopover', () => {
  it('names the button, sets haspopup and opens a dialog with the lead sentence', async () => {
    render(<HealthPopover {...props()} />);
    const button = screen.getByRole('button', { name: 'Workspace health: Needs sync' });
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveTextContent('Needs sync');
    await userEvent.click(button);
    const dialog = screen.getByRole('dialog', { name: 'Workspace health: Needs sync' });
    expect(dialog).toHaveTextContent('Needs sync: 1 change here is not on GitHub yet.');
    expect(dialog).toHaveTextContent('Last synced 5 min ago');
  });

  it('runs an action, shows its loading label, and closes on Escape', async () => {
    const onClick = vi.fn();
    const { rerender } = render(<HealthPopover {...props({ defaultOpen: true, actions: [{ id: 's', label: 'Sync', loadingLabel: 'Syncing…', variant: 'primary', onClick }] })} />);
    await userEvent.click(screen.getByRole('button', { name: 'Sync' }));
    expect(onClick).toHaveBeenCalledOnce();
    rerender(<HealthPopover {...props({ defaultOpen: true, actions: [{ id: 's', label: 'Sync', loadingLabel: 'Syncing…', loading: true }] })} />);
    expect(screen.getByRole('button', { name: 'Syncing…' })).toHaveAttribute('aria-busy', 'true');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('shows ignored rules on demand and asks before cleaning up', async () => {
    const onCleanUp = vi.fn();
    render(
      <HealthPopover
        {...props({
          defaultOpen: true,
          rules: {
            summary: '1 saved permission rule is ignored',
            showLabel: 'Show',
            hideLabel: 'Hide',
            cleanUpLabel: 'Clean up',
            confirmQuestion: 'Remove 1 ignored rule?',
            confirmLabel: 'Remove',
            cancelLabel: 'Cancel',
            groups: [{ heading: 'Saved on this computer', rules: ['Bash(*)'] }],
            onCleanUp,
          },
        })}
      />,
    );
    expect(screen.queryByText('Bash(*)')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(screen.getByText('Bash(*)')).toHaveAttribute('title', 'Bash(*)');
    await userEvent.click(screen.getByRole('button', { name: 'Clean up' }));
    expect(screen.getByRole('group')).toHaveTextContent('Remove 1 ignored rule?');
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onCleanUp).toHaveBeenCalledOnce();
  });

  it('lists leftover processes and disables the other Stop buttons while one runs', () => {
    render(
      <HealthPopover
        {...props({
          defaultOpen: true,
          processes: [
            { id: '1', text: 'Process 11', stopLabel: 'Stop', stoppingLabel: 'Stopping…', stopping: true },
            { id: '2', text: 'Process 22', stopLabel: 'Stop', stoppingLabel: 'Stopping…', error: 'Could not stop process 22.' },
          ],
        })}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Could not stop process 22.');
    expect(screen.getByRole('button', { name: 'Stop' })).toBeDisabled();
  });

  it('draws inline without a trigger', () => {
    render(<HealthPopover {...props({ inline: true })} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

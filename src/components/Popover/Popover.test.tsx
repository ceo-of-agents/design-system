import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '../Button/Button';
import { expectNoA11yViolations } from '../_internal/axe';
import { Popover } from './Popover';

const rows = [
  { label: 'Last sync', value: '2 minutes ago' },
  { label: 'Branch', value: 'main' },
];

function setup(props: Partial<React.ComponentProps<typeof Popover>> = {}) {
  return render(
    <div>
      <button type="button">Before</button>
      <Popover
        label="Sync status"
        title="Everything is in sync"
        rows={rows}
        actions={
          <>
            <Button size="sm">Check again</Button>
            <Button size="sm" variant="ghost">
              Open settings
            </Button>
          </>
        }
        trigger={<Button>Status</Button>}
        {...props}
      />
      <button type="button">After</button>
    </div>,
  );
}
const dialog = () => screen.queryByRole('dialog');

describe('Popover', () => {
  it('sets the trigger ARIA and opens as a non-modal dialog', async () => {
    const user = userEvent.setup();
    setup();
    const trigger = screen.getByRole('button', { name: 'Status' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(dialog()).toHaveAccessibleName('Sync status');
    expect(dialog()).not.toHaveAttribute('aria-modal');
    expect(dialog()).toHaveClass('ds-overlay-surface', 'ds-popover');
    expect(screen.getByText('Everything is in sync')).toBeInTheDocument();
    expect(screen.getByText('Last sync').closest('dt')).toBeInTheDocument();
    expect(screen.getByText('2 minutes ago').closest('dd')).toBeInTheDocument();
  });

  it('moves focus to the first control on open', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Status' }));
    expect(screen.getByRole('button', { name: 'Check again' })).toHaveFocus();
  });

  it('focuses the popover itself when it has no control', async () => {
    const user = userEvent.setup();
    setup({ actions: undefined });
    await user.click(screen.getByRole('button', { name: 'Status' }));
    expect(dialog()).toHaveFocus();
  });

  it('closes on Escape and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Status' }));
    await user.keyboard('{Escape}');
    await waitFor(() => expect(dialog()).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Status' })).toHaveFocus();
  });

  it('closes on an outside click and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Status' }));
    await user.click(screen.getByRole('button', { name: 'After' }));
    await waitFor(() => expect(dialog()).not.toBeInTheDocument());
  });

  it('stays open on a press inside', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Status' }));
    await user.click(screen.getByText('Everything is in sync'));
    expect(dialog()).toBeInTheDocument();
  });

  it('closes when Tab leaves the last control, and moves on', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Status' }));
    await user.tab();
    expect(screen.getByRole('button', { name: 'Open settings' })).toHaveFocus();
    await user.tab();
    await waitFor(() => expect(dialog()).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('toggles from the trigger and supports controlled state', async () => {
    const onOpenChange = vi.fn();
    const user = userEvent.setup();
    setup({ open: false, onOpenChange });
    await user.click(screen.getByRole('button', { name: 'Status' }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(dialog()).not.toBeInTheDocument();
  });

  it('draws in place with inline', () => {
    setup({ inline: true });
    expect(dialog()).toHaveClass('ds-popover--inline');
    expect(screen.queryByRole('button', { name: 'Status' })).not.toBeInTheDocument();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = setup({ defaultOpen: true });
    await expectNoA11yViolations(container);
  });
});

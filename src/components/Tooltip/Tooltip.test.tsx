import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Tooltip } from './Tooltip';
import { expectNoA11yViolations } from '../_internal/axe';

function setup(props: Partial<React.ComponentProps<typeof Tooltip>> = {}) {
  return render(
    <Tooltip content="Archive this thread" delay={40} {...props}>
      <button type="button">Archive</button>
    </Tooltip>,
  );
}

describe('Tooltip', () => {
  it('starts hidden and is not linked to the trigger when it only repeats the name', () => {
    setup();
    const button = screen.getByRole('button', { name: 'Archive' });
    expect(button).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('links to the trigger with aria-describedby when it adds a shortcut, or when asked', () => {
    const { unmount } = setup({ shortcut: 'Cmd+E' });
    const button = screen.getByRole('button', { name: 'Archive' });
    const id = button.getAttribute('aria-describedby')!;
    expect(document.getElementById(id)).toHaveAttribute('role', 'tooltip');
    unmount();
    setup({ describes: true, forceOpen: true });
    expect(screen.getByRole('button')).toHaveAccessibleDescription('Archive this thread');
  });

  it('shows on hover only after the delay and hides on leave', async () => {
    const user = userEvent.setup({ delay: null });
    setup();
    await user.hover(screen.getByRole('button'));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    await screen.findByRole('tooltip');
    expect(screen.getByRole('tooltip')).toHaveTextContent('Archive this thread');
    await user.unhover(screen.getByRole('button'));
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  });

  it('shows on keyboard focus, hides on Escape and on blur', async () => {
    const user = userEvent.setup({ delay: null });
    render(
      <div>
        <Tooltip content="Archive this thread" delay={40}>
          <button type="button">Archive</button>
        </Tooltip>
        <button type="button">Other</button>
      </div>,
    );
    await user.tab();
    await screen.findByRole('tooltip');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
    await user.tab();
    await user.tab({ shift: true });
    await screen.findByRole('tooltip');
    await user.tab();
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  });

  it('stays open while the pointer is over the tooltip itself', async () => {
    const user = userEvent.setup({ delay: null });
    setup();
    await user.hover(screen.getByRole('button'));
    const tip = await screen.findByRole('tooltip');
    await user.hover(tip);
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  it('keeps an existing aria-describedby and supports placement and shortcut', () => {
    render(
      <Tooltip content="Archive" shortcut="E" placement="bottom">
        <button type="button" aria-describedby="note">
          Archive
        </button>
      </Tooltip>,
    );
    const button = screen.getByRole('button');
    expect(button.getAttribute('aria-describedby')).toMatch(/^note /);
    const tip = document.querySelector('[role="tooltip"]')!;
    expect(tip).toHaveClass('ds-tooltip--bottom');
    expect(tip).toHaveTextContent('Archive');
    expect(tip).toHaveTextContent('E');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = setup();
    await expectNoA11yViolations(container);
  });
});

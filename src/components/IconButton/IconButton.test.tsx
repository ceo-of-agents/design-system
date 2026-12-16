import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IconButton } from './IconButton';
import { expectNoA11yViolations } from '../_internal/axe';

const icon = <svg aria-hidden="true" />;

describe('IconButton', () => {
  it('is named by its label', () => {
    render(<IconButton label="Close">{icon}</IconButton>);
    const button = screen.getByRole('button', { name: 'Close' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).not.toHaveAttribute('aria-pressed');
  });

  it('fires on click, Enter and Space, but not when disabled', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <IconButton label="Close" onClick={onClick}>
        {icon}
      </IconButton>,
    );
    screen.getByRole('button').focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    await user.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(3);
    rerender(
      <IconButton label="Close" onClick={onClick} disabled>
        {icon}
      </IconButton>,
    );
    await user.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('toggled sets aria-pressed and follows the state', async () => {
    const user = userEvent.setup();
    function Toggle() {
      const [on, setOn] = useState(false);
      return (
        <IconButton label="Side panel" toggled={on} onClick={() => setOn(!on)}>
          {icon}
        </IconButton>
      );
    }
    render(<Toggle />);
    const button = screen.getByRole('button', { name: 'Side panel' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    await user.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
  });

  it('takes the primary and overlay variants', () => {
    const { rerender } = render(
      <IconButton label="Send answer" variant="primary">
        {icon}
      </IconButton>,
    );
    expect(screen.getByRole('button')).toHaveClass('ds-icon-button--primary');
    rerender(
      <IconButton label="Open image" variant="overlay">
        {icon}
      </IconButton>,
    );
    expect(screen.getByRole('button')).toHaveClass('ds-icon-button--overlay');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <IconButton label="Close" toggled>
        {icon}
      </IconButton>,
    );
    await expectNoA11yViolations(container);
  });

  it('passes aria-pressed to every variant (only ghost styles it)', () => {
    render(
      <>
        <IconButton label="Ghost" toggled>
          {icon}
        </IconButton>
        <IconButton label="Send" variant="primary" toggled>
          {icon}
        </IconButton>
        <IconButton label="Zoom" variant="overlay" toggled>
          {icon}
        </IconButton>
      </>,
    );
    for (const name of ['Ghost', 'Send', 'Zoom']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
    }
    expect(screen.getByRole('button', { name: 'Ghost' })).toHaveClass('ds-icon-button--ghost');
    expect(screen.getByRole('button', { name: 'Send' })).not.toHaveClass('ds-icon-button--ghost');
    expect(screen.getByRole('button', { name: 'Zoom' })).not.toHaveClass('ds-icon-button--ghost');
  });
});

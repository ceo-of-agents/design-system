import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Button', () => {
  it('is a native button named by its text, type="button" by default', () => {
    render(<Button>Save changes</Button>);
    const button = screen.getByRole('button', { name: 'Save changes' });
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('type', 'button');
  });

  it('takes a variant and a size as classes', () => {
    render(
      <Button variant="danger" size="sm">
        Delete
      </Button>,
    );
    expect(screen.getByRole('button')).toHaveClass('ds-button--danger', 'ds-button--sm');
  });

  it('fires on click, Enter and Space', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button onClick={onClick}>Save changes</Button>);
    await user.click(screen.getByRole('button'));
    screen.getByRole('button').focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('does not fire when disabled', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <Button disabled onClick={onClick}>
        Save changes
      </Button>,
    );
    await user.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('loading sets aria-busy, shows a spinner, keeps its name and blocks clicks', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <Button loading onClick={onClick}>
        Save changes
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Save changes' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelector('.ds-button-spinner')).not.toBeNull();
    await user.click(button);
    button.focus();
    await user.keyboard('{Enter}');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('has no aria-busy when not loading', () => {
    render(<Button>Save changes</Button>);
    expect(screen.getByRole('button')).not.toHaveAttribute('aria-busy');
  });

  it('forwards its ref', () => {
    const ref = { current: null as HTMLButtonElement | null };
    render(<Button ref={ref}>Save changes</Button>);
    expect(ref.current).toBe(screen.getByRole('button'));
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Button leadingIcon={<svg aria-hidden="true" />}>Save changes</Button>);
    await expectNoA11yViolations(container);
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button';
import { expectNoA11yViolations } from '../_internal/axe';
import { readSrc, rule } from '../../../test/css-helpers';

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
    expect(container.querySelector('.ds-spinner')).not.toBeNull();
    await user.click(button);
    button.focus();
    await user.keyboard('{Enter}');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('loading replaces the leading icon with the shared spinner and keeps the label visible', () => {
    const { container } = render(
      <Button loading leadingIcon={<svg data-testid="icon" aria-hidden="true" />}>
        Save changes
      </Button>,
    );
    expect(screen.queryByTestId('icon')).toBeNull();
    expect(container.querySelectorAll('.ds-spinner')).toHaveLength(1);
    expect(screen.getByRole('button')).toHaveClass('ds-button--icon-start');
  });

  it('loading without a leading icon keeps the label in layout and lays the spinner over it', () => {
    const { container } = render(<Button loading>Save changes</Button>);
    const button = screen.getByRole('button', { name: 'Save changes' });
    expect(button).toHaveClass('ds-button--loading-overlay');
    expect(button).not.toHaveClass('ds-button--icon-start');
    expect(container.querySelector('.ds-button__label')).toHaveTextContent('Save changes');
    expect(container.querySelectorAll('.ds-spinner')).toHaveLength(1);
  });

  it('keeps the loading overlay in the stylesheet (label transparent, spinner positioned)', () => {
    const css = readSrc('components/Button/Button.css');
    expect(rule(css, '.ds-button--loading-overlay .ds-button__label')).toContain('color: transparent');
    expect(rule(css, '.ds-button--loading-overlay > .ds-spinner')).toContain('position: absolute');
  });

  it('option variant shows its letter and can fill the width', () => {
    render(
      <Button variant="option" letter="A" block>
        Flat price per month
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'A Flat price per month' });
    expect(button).toHaveClass('ds-button--option', 'ds-button--block');
    expect(button.querySelector('.ds-button__letter')).toHaveTextContent('A');
  });

  it('takes the destructive variant', () => {
    render(<Button variant="destructive">Delete</Button>);
    expect(screen.getByRole('button')).toHaveClass('ds-button--destructive');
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

describe('Button with aria-disabled', () => {
  it.each(['primary', 'quiet', 'ghost', 'destructive', 'danger', 'option'] as const)('%s stays focusable and ignores clicks', async (variant) => {
    const onClick = vi.fn();
    render(
      <Button variant={variant} aria-disabled="true" onClick={onClick}>
        Create
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Create' });
    expect(button).not.toBeDisabled();
    await userEvent.tab();
    expect(button).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('does not submit its form, and `false` changes nothing', async () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const onClick = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit" aria-disabled>
          Send
        </Button>
        <Button aria-disabled={false} onClick={onClick}>
          Go
        </Button>
      </form>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onClick).toHaveBeenCalledOnce();
  });
});

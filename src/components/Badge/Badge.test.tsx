import { act, fireEvent, render, screen } from '@testing-library/react';
import { Badge, Counter, Dot } from './Badge';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Badge, Counter, Dot', () => {
  it('Badge shows its text with the tone class and is hidden from assistive technology', () => {
    const { container } = render(<Badge tone="neutral">New</Badge>);
    const badge = container.firstElementChild as HTMLElement;
    expect(badge).toHaveClass('ds-badge', 'ds-badge--neutral');
    expect(badge).toHaveAttribute('aria-hidden', 'true');
    expect(badge).toHaveTextContent('New');
  });

  it('Counter shows the number and caps it at 99+', () => {
    const { rerender, container } = render(<Counter count={7} />);
    expect(container.textContent).toBe('7');
    rerender(<Counter count={120} />);
    expect(container.textContent).toBe('99+');
    rerender(<Counter count={12} max={9} />);
    expect(container.textContent).toBe('9+');
  });

  it('Counter draws nothing at zero', () => {
    const { container } = render(<Counter count={0} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('the violet counter pops when its count changes, not on first paint, and the neutral one never does', () => {
    const { rerender, container } = render(<Counter count={1} />);
    const badge = () => container.firstElementChild as HTMLElement;
    expect(badge()).not.toHaveClass('is-popping');
    rerender(<Counter count={2} />);
    expect(badge()).toHaveClass('is-popping');
    act(() => {
      fireEvent(badge(), new Event('animationend', { bubbles: true }));
    });
    expect(badge()).not.toHaveClass('is-popping');
    const neutral = render(<Counter count={1} tone="neutral" />);
    neutral.rerender(<Counter count={2} tone="neutral" />);
    expect(neutral.container.firstElementChild).not.toHaveClass('is-popping');
  });

  it('Dot is hidden without a label and an image with one', () => {
    const { rerender, container } = render(<Dot />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    rerender(<Dot label="Working" />);
    expect(container.firstElementChild).not.toHaveAttribute('aria-hidden');
    expect(screen.getByRole('img', { name: 'Working' })).toHaveClass('ds-dot');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <div>
        <Badge>2</Badge>
        <Counter count={5} />
        <Dot label="Working" />
      </div>,
    );
    await expectNoA11yViolations(container);
  });

  it('stays silent: aria-hidden, no live region, and the parent name carries the count', () => {
    const { container } = render(
      <button type="button" aria-label="Inbox, 3 new">
        <Counter count={3} />
      </button>,
    );
    const badge = container.querySelector('.ds-badge') as HTMLElement;
    expect(badge).toHaveAttribute('aria-hidden', 'true');
    expect(badge).not.toHaveAttribute('aria-live');
    expect(badge).not.toHaveAttribute('role');
    expect(container.querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull();
    expect(screen.getByRole('button', { name: 'Inbox, 3 new' })).toBeInTheDocument();
  });
});

import { act, fireEvent, render, screen } from '@testing-library/react';
import { Badge, Counter, Dot } from './Badge';
import { readSrc, rule } from '../../../test/css-helpers';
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

  it('pops when a count rises or a badge appears, crossfades when it falls, and never loops', () => {
    const { rerender, container } = render(<Counter count={2} />);
    const badge = () => container.firstElementChild as HTMLElement;
    const settle = () => act(() => { fireEvent(badge(), new Event('animationend', { bubbles: true })); });
    rerender(<Counter count={3} />);
    expect(badge()).toHaveClass('is-popping');
    expect(badge()).not.toHaveClass('is-fading');
    settle();
    expect(badge()).not.toHaveClass('is-popping');
    rerender(<Counter count={1} />);
    expect(badge()).toHaveClass('is-fading');
    expect(badge()).not.toHaveClass('is-popping');
    settle();
    expect(badge()).not.toHaveClass('is-fading');
    // A badge that appears (0 to n) pops.
    rerender(<Counter count={0} />);
    rerender(<Counter count={1} />);
    expect(badge()).toHaveClass('is-popping');
    // Re-rendering with the same count does nothing more.
    settle();
    rerender(<Counter count={1} />);
    expect(badge()).not.toHaveClass('is-popping');
  });

  it('the pop is a one-frame fade under reduced motion and never a loop (stylesheet contract)', () => {
    const css = readSrc('components/Badge/Badge.css');
    expect(rule(css, '.ds-badge.is-popping')).toContain('ds-pop var(--motion-duration-base) var(--motion-easing-pop)');
    expect(rule(css, '.ds-badge.is-popping')).not.toContain('infinite');
    expect(rule(css, '.ds-badge.is-fading')).toContain('var(--motion-duration-fast) var(--motion-easing-appear)');
    expect(css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))).toContain('animation-name: ds-fade-in');
  });

  it('a Dot breathes only while live: the halo class is on a live dot and on no other', () => {
    const { container, rerender } = render(<Dot label="Working" />);
    const dot = () => container.firstElementChild as HTMLElement;
    expect(dot()).not.toHaveClass('ds-live-halo');
    rerender(<Dot label="Working" live />);
    expect(dot()).toHaveClass('ds-live-halo');
    expect(dot().style.getPropertyValue('--ds-live-phase')).toMatch(/^-?\d+ms$/);
    rerender(<Dot label="Working" live={false} />);
    expect(dot()).not.toHaveClass('ds-live-halo');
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

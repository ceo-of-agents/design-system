import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PanelSection } from './PanelSection';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { readSrc, rule } from '../../../test/css-helpers';
import { expectNoA11yViolations } from '../_internal/axe';

const actions = (
  <>
    <IconButton size="sm" label="Expand to focus view">
      <Icon name="expand" />
    </IconButton>
    <IconButton size="sm" label="Open org chart">
      <Icon name="org-chart" />
    </IconButton>
  </>
);

const endFold = () => {
  const fold = document.querySelector('.ds-fold') as HTMLElement;
  act(() => {
    fireEvent.transitionEnd(fold, { propertyName: 'grid-template-rows' });
  });
};

describe('PanelSection', () => {
  it('is a section named by its title, with a toggle that controls the content', () => {
    render(
      <PanelSection title="Departments" count={4}>
        <button type="button">Chat</button>
      </PanelSection>,
    );
    const section = screen.getByRole('region', { name: 'Departments' });
    const toggle = screen.getByRole('button', { name: 'Departments' });
    expect(section).toContainElement(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-controls', screen.getByRole('button', { name: 'Chat' }).closest('.ds-fold__inner')?.id);
  });

  it('collapse: inert at once, hidden when the fold ends, and the content leaves the tab order', async () => {
    const user = userEvent.setup();
    render(
      <PanelSection title="Departments">
        <button type="button">Chat</button>
      </PanelSection>,
    );
    const inner = document.querySelector('.ds-fold__inner') as HTMLElement;
    await user.click(screen.getByRole('button', { name: 'Departments' }));
    expect(screen.getByRole('button', { name: 'Departments' })).toHaveAttribute('aria-expanded', 'false');
    expect(inner).toHaveAttribute('inert');
    expect(inner).not.toHaveAttribute('hidden');
    expect(document.querySelector('.ds-fold')).not.toHaveClass('is-open');
    endFold();
    expect(inner).toHaveAttribute('hidden');
    expect(screen.getByRole('button', { name: 'Departments' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Chat', hidden: true })).not.toHaveFocus();
  });

  it('expanding clears hidden and inert and opens the fold; Enter and Space toggle', async () => {
    const user = userEvent.setup();
    render(
      <PanelSection title="Departments" defaultOpen={false}>
        <button type="button">Chat</button>
      </PanelSection>,
    );
    const inner = document.querySelector('.ds-fold__inner') as HTMLElement;
    expect(inner).toHaveAttribute('hidden');
    expect(inner).toHaveAttribute('inert');
    screen.getByRole('button', { name: 'Departments' }).focus();
    await user.keyboard('{Enter}');
    expect(inner).not.toHaveAttribute('hidden');
    expect(inner).not.toHaveAttribute('inert');
    expect(document.querySelector('.ds-fold')).toHaveClass('is-open');
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: 'Departments' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('can be controlled', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <PanelSection title="Departments" open onOpenChange={onOpenChange}>
        x
      </PanelSection>,
    );
    await user.click(screen.getByRole('button', { name: 'Departments' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole('button', { name: 'Departments' })).toHaveAttribute('aria-expanded', 'true');
    rerender(
      <PanelSection title="Departments" open={false} onOpenChange={onOpenChange}>
        x
      </PanelSection>,
    );
    expect(screen.getByRole('button', { name: 'Departments' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('badge count: a soft violet badge named with the number, not live', () => {
    render(
      <PanelSection title="Waiting on you" count={3} countKind="badge" countLabel="3 waiting on you">
        x
      </PanelSection>,
    );
    const badge = screen.getByRole('img', { name: '3 waiting on you' });
    expect(badge).toHaveClass('ds-badge', 'ds-badge--soft');
    expect(badge).not.toHaveAttribute('aria-live');
    expect(badge).not.toHaveAttribute('aria-hidden');
  });

  it('plain count: a muted number, no badge', () => {
    const { container } = render(
      <PanelSection title="Departments" count={4}>
        x
      </PanelSection>,
    );
    expect(container.querySelector('.ds-section-head__count')).toHaveTextContent('4');
    expect(container.querySelector('.ds-badge')).toBeNull();
  });

  it('a badge of zero draws nothing', () => {
    const { container } = render(
      <PanelSection title="Waiting on you" count={0} countKind="badge" countLabel="0 waiting on you">
        x
      </PanelSection>,
    );
    expect(container.querySelector('.ds-badge')).toBeNull();
  });

  it('the badge pops once when the count changes, never on first paint', () => {
    const { rerender, container } = render(
      <PanelSection title="Waiting on you" count={1} countKind="badge" countLabel="1 waiting on you">
        x
      </PanelSection>,
    );
    const badge = () => container.querySelector('.ds-badge') as HTMLElement;
    expect(badge()).not.toHaveClass('is-popping');
    rerender(
      <PanelSection title="Waiting on you" count={2} countKind="badge" countLabel="2 waiting on you">
        x
      </PanelSection>,
    );
    expect(badge()).toHaveClass('is-popping');
    act(() => {
      fireEvent(badge(), new Event('animationend', { bubbles: true }));
    });
    expect(badge()).not.toHaveClass('is-popping');
  });

  it('a plain count never pops', () => {
    const { rerender, container } = render(
      <PanelSection title="Departments" count={1}>
        x
      </PanelSection>,
    );
    rerender(
      <PanelSection title="Departments" count={2}>
        x
      </PanelSection>,
    );
    expect(container.querySelector('.is-popping')).toBeNull();
  });

  it('takes trailing Icon buttons that stay available while the section is collapsed', async () => {
    const user = userEvent.setup();
    render(
      <PanelSection title="Departments" count={4} actions={actions}>
        x
      </PanelSection>,
    );
    await user.click(screen.getByRole('button', { name: 'Departments' }));
    expect(screen.getByRole('button', { name: 'Expand to focus view' })).toHaveClass('ds-icon-button--sm');
    expect(screen.getByRole('button', { name: 'Open org chart' })).toBeEnabled();
  });

  it('compact is the shorter period row', () => {
    const { container } = render(
      <PanelSection title="This week" count={3} compact>
        x
      </PanelSection>,
    );
    expect(container.querySelector('.ds-section-head')).toHaveClass('ds-section-head--compact');
  });

  it('has no detectable accessibility violations, open and collapsed', async () => {
    const { container } = render(
      <div>
        <PanelSection title="Waiting on you" count={3} countKind="badge" countLabel="3 waiting on you" actions={actions}>
          <button type="button">Approve</button>
        </PanelSection>
        <PanelSection title="Departments" count={4} defaultOpen={false}>
          <button type="button">Chat</button>
        </PanelSection>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

describe('PanelSection fold CSS contract', () => {
  const css = readSrc('components/PanelSection/PanelSection.css');
  it('has no transition at rest: only .is-animating (a press of the toggle) animates', () => {
    expect(rule(css, '.ds-fold')).not.toContain('transition');
    expect(rule(css, '.ds-section-head__chevron')).not.toContain('transition');
    expect(rule(css, '.ds-panel-section')).toContain('overflow-x: clip');
  });
  it('the clip carries no margin or padding; the gap under the head is padding on the body inside it', () => {
    const inner = rule(css, '.ds-fold__inner');
    expect(inner).toContain('overflow: hidden');
    expect(inner).toContain('min-height: 0');
    expect(inner).not.toMatch(/margin|padding/);
    expect(css).not.toMatch(/\.ds-fold\.is-open[^{]*\{[^}]*margin/);
    expect(rule(css, '.ds-fold__body')).toContain('padding-top: var(--space-8)');
  });
  it('one transition both ways, and reduced motion makes it one frame', () => {
    expect(rule(css, '.ds-panel-section.is-animating > .ds-fold')).toContain('transition: grid-template-rows var(--motion-duration-fold) var(--motion-easing-move)');
    expect(rule(css, '.ds-fold.is-open')).not.toContain('transition');
    expect(css).toMatch(/prefers-reduced-motion: reduce\)[\s\S]*\.ds-panel-section\.is-animating > \.ds-fold,[\s\S]*transition-duration: var\(--motion-duration-frame\)/);
  });
  it('the content sits in the body wrapper inside the clip', () => {
    render(<PanelSection title="Departments"><button type="button">Chat</button></PanelSection>);
    expect(document.querySelector('.ds-fold__inner > .ds-fold__body > button')).not.toBeNull();
  });
});

describe('PanelSection animation and mounting', () => {
  it('does not animate on mount, when `open` changes from outside, or when the content changes', () => {
    const { rerender, container } = render(<PanelSection title="Waiting" open={false}><p>one</p></PanelSection>);
    const section = container.querySelector('.ds-panel-section') as HTMLElement;
    expect(section).not.toHaveClass('is-animating');
    expect(container.querySelector('.ds-fold__inner')).toHaveAttribute('hidden');
    rerender(<PanelSection title="Waiting" open><p>one</p></PanelSection>);
    expect(section).not.toHaveClass('is-animating');
    rerender(<PanelSection title="Waiting" open><p>one</p><p>two</p></PanelSection>);
    expect(section).not.toHaveClass('is-animating');
    rerender(<PanelSection title="Waiting" open={false}><p>one</p><p>two</p></PanelSection>);
    expect(section).not.toHaveClass('is-animating');
    expect(container.querySelector('.ds-fold__inner')).toHaveAttribute('hidden');
  });

  it('animates once on a user toggle and keeps the children mounted', async () => {
    const user = userEvent.setup();
    const { container } = render(<PanelSection title="Waiting"><p>one</p></PanelSection>);
    const child = screen.getByText('one');
    const section = container.querySelector('.ds-panel-section') as HTMLElement;
    await user.click(screen.getByRole('button', { name: 'Waiting' }));
    expect(section).toHaveClass('is-animating');
    expect(screen.getByText('one')).toBe(child);
    fireEvent.transitionEnd(container.querySelector('.ds-fold') as HTMLElement);
    expect(section).not.toHaveClass('is-animating');
    expect(container.querySelector('.ds-fold__inner')).toHaveAttribute('hidden');
    expect(screen.getByText('one', { selector: 'p' })).toBe(child);
    await user.click(screen.getByRole('button', { name: 'Waiting' }));
    expect(screen.getByText('one')).toBe(child);
  });
});

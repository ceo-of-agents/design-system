import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RoleActions } from './RoleActions';
import { expectNoA11yViolations } from '../_internal/axe';
import { readSrc, rule } from '../../../test/css-helpers';

const action = (label: string, onClick = () => {}) => ({ label, onClick });
const all = { schedule: action('Scheduled: Sam'), skills: action('Skills: Sam'), chat: action('Chat: Sam') };
const names = () => screen.queryAllByRole('button').map((b) => b.getAttribute('aria-label'));

describe('RoleActions', () => {
  it('draws clock, skills, chat in that order as 24 px buttons with a 16 icon and nothing extra', () => {
    const { container } = render(<RoleActions {...all} />);
    expect(names()).toEqual(['Scheduled: Sam', 'Skills: Sam', 'Chat: Sam']);
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveClass('ds-icon-button--xs', 'ds-icon-button--ghost');
      expect(button.children).toHaveLength(1);
      expect(button.firstElementChild!.tagName.toLowerCase()).toBe('svg');
      expect(button).not.toHaveAttribute('aria-pressed');
      expect(button).not.toHaveAttribute('aria-disabled');
    }
    expect(container.querySelectorAll('[role="tooltip"]')).toHaveLength(3);
  });

  it('draws no button for an omitted action, and nothing without any', () => {
    const { rerender, container } = render(<RoleActions schedule={all.schedule} chat={all.chat} />);
    expect(names()).toEqual(['Scheduled: Sam', 'Chat: Sam']);
    rerender(<RoleActions />);
    expect(container).toBeEmptyDOMElement();
  });

  it('takes the buttons out of the tab order with tabStop false', () => {
    render(<RoleActions {...all} tabStop={false} />);
    for (const button of screen.getAllByRole('button')) expect(button.tabIndex).toBe(-1);
  });

  it('calls its action and stops click, Enter and Space from the parent, not Escape', async () => {
    const onClick = vi.fn();
    const parentClick = vi.fn();
    const parentKey = vi.fn();
    const user = userEvent.setup();
    render(
      <div onClick={parentClick} onKeyDown={(e) => parentKey(e.key)}>
        <RoleActions chat={action('Chat: Sam', onClick)} />
      </div>,
    );
    await user.click(screen.getByRole('button'));
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(3);
    expect(parentClick).not.toHaveBeenCalled();
    expect(parentKey).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(parentKey).toHaveBeenCalledWith('Escape');
  });

  it('shows the name as the tooltip', async () => {
    const user = userEvent.setup();
    const { container } = render(<RoleActions {...all} />);
    await user.hover(screen.getByRole('button', { name: 'Skills: Sam' }));
    await vi.waitFor(() => expect(container.querySelectorAll('[role="tooltip"]:not([hidden])')).toHaveLength(1));
    expect(container.querySelector('[role="tooltip"]:not([hidden])')).toHaveTextContent('Skills: Sam');
  });

  it('has the soft and muted forms, with 16 px icons and the stronger fill on a soft row', () => {
    const { container } = render(<RoleActions {...all} surface="soft" muted />);
    expect(container.firstElementChild).toHaveClass('ds-role-actions--soft', 'ds-role-actions--muted');
    const css = readSrc('components/RoleActions/RoleActions.css');
    expect(rule(css, '.ds-role-actions')).toContain('gap: var(--space-2)');
    expect(rule(css, '.ds-role-actions .ds-icon-button > svg')).toContain('width: var(--size-icon-16)');
    expect(rule(css, '.ds-role-actions--soft .ds-icon-button')).toContain('--_bg-hover: var(--color-bg-soft-hover)');
    expect(rule(css, '.ds-role-actions--muted .ds-icon-button')).toContain('--_fg: var(--color-text-muted)');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<RoleActions {...all} />);
    await expectNoA11yViolations(container);
  });
});

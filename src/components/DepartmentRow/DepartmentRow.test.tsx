import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DepartmentList, DepartmentRow } from './DepartmentRow';
import { expectNoA11yViolations } from '../_internal/axe';
import { readSrc, rule } from '../../../test/css-helpers';

const list = (props: Partial<Parameters<typeof DepartmentRow>[0]> = {}) => (
  <DepartmentList label="Departments">
    <DepartmentRow
      name="Sam"
      role="Engineering"
      scheduleLabel="Scheduled: Sam"
      onSchedule={() => {}}
      skillsLabel="Skills: Sam"
      onSkills={() => {}}
      chatLabel="Chat: Sam"
      onChat={() => {}}
      {...props}
    />
    <DepartmentRow name="Riley" role="Design" />
  </DepartmentList>
);

describe('DepartmentRow', () => {
  it('is a list item in a named list and shows "Name (Role)"', () => {
    render(list());
    const ul = screen.getByRole('list', { name: 'Departments' });
    expect(within(ul).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('Sam')).toHaveClass('ds-dept-row__name');
    expect(screen.getByText('(Engineering)')).toHaveClass('ds-dept-row__role');
  });

  it('is not a tab stop; its three icon buttons are, in order, with no visible word', async () => {
    const user = userEvent.setup();
    render(list());
    const row = screen.getAllByRole('listitem')[0]!;
    expect(row).not.toHaveAttribute('tabindex');
    const buttons = within(row).getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['Scheduled: Sam', 'Skills: Sam', 'Chat: Sam']);
    for (const button of buttons) {
      expect(button).toHaveClass('ds-icon-button--xs');
      expect(button.textContent).toBe('');
      expect(button.querySelector('svg')).not.toBeNull();
      await user.tab();
      expect(button).toHaveFocus();
    }
    expect(row.querySelector('.ds-role-actions')).toHaveClass('ds-role-actions--soft', 'ds-dept-row__actions');
  });

  it('calls each callback and never the row', async () => {
    const calls = { onSchedule: vi.fn(), onSkills: vi.fn(), onChat: vi.fn(), onClick: vi.fn() };
    const user = userEvent.setup();
    render(list(calls));
    for (const name of ['Scheduled: Sam', 'Skills: Sam', 'Chat: Sam']) await user.click(screen.getByRole('button', { name }));
    expect(calls.onSchedule).toHaveBeenCalledTimes(1);
    expect(calls.onSkills).toHaveBeenCalledTimes(1);
    expect(calls.onChat).toHaveBeenCalledTimes(1);
    expect(calls.onClick).not.toHaveBeenCalled();
  });

  it('leaves out the clock without onSchedule', () => {
    render(list({ onSchedule: undefined }));
    expect(screen.queryByRole('button', { name: 'Scheduled: Sam' })).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('draws a working Dot with the given name, static and an image', () => {
    render(list({ working: true, workingLabel: 'Working' }));
    const dot = screen.getByRole('img', { name: 'Working' });
    expect(dot).toHaveClass('ds-dot');
    expect(dot.className).not.toMatch(/pulse/);
  });

  it('draws no Dot when idle', () => {
    render(list());
    expect(screen.queryByRole('img', { name: 'Working' })).not.toBeInTheDocument();
  });

  it('has no actions when disabled', () => {
    render(list({ disabled: true }));
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the full name in a tooltip only while truncated', async () => {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100);
    const user = userEvent.setup();
    render(list());
    await user.hover(screen.getByText('Sam'));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 260));
    });
    expect(screen.getAllByRole('tooltip')[0]).toHaveTextContent('Sam (Engineering)');
    vi.restoreAllMocks();
  });

  it('keeps the actions in the row flow with or without the deprecated actionsAlwaysVisible', () => {
    render(list({ actionsAlwaysVisible: true }));
    const row = screen.getByText('Sam').closest('li')!;
    expect(row).not.toHaveClass('ds-dept-row--actions-visible');
    expect(row).not.toHaveAttribute('actionsalwaysvisible');
    const css = readSrc('components/DepartmentRow/DepartmentRow.css');
    expect(rule(css, '.ds-dept-row__actions')).not.toMatch(/opacity|absolute/);
  });

  it('makes the avatar a button "Change look: {name}" with onLookClick, and does not click the row', async () => {
    const user = userEvent.setup();
    const onLookClick = vi.fn();
    const onRowClick = vi.fn();
    const { container, rerender } = render(list({ onClick: onRowClick }));
    expect(screen.queryByRole('button', { name: 'Change look: Sam' })).not.toBeInTheDocument();
    rerender(list({ onClick: onRowClick, onLookClick }));
    const button = screen.getByRole('button', { name: 'Change look: Sam' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('ds-avatar-button');
    await user.click(button);
    expect(onLookClick).toHaveBeenCalledTimes(1);
    expect(onRowClick).not.toHaveBeenCalled();
    button.focus();
    await user.keyboard('{Enter}');
    expect(onLookClick).toHaveBeenCalledTimes(2);
    await expectNoA11yViolations(container);
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(list({ working: true, workingLabel: 'Working' }));
    await expectNoA11yViolations(container);
  });
});

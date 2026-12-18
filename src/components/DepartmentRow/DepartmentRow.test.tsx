import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DepartmentList, DepartmentRow } from './DepartmentRow';
import { expectNoA11yViolations } from '../_internal/axe';

const list = (props: Partial<Parameters<typeof DepartmentRow>[0]> = {}) => (
  <DepartmentList label="Departments">
    <DepartmentRow
      name="Sam"
      role="Engineering"
      skillsLabel="Sam's skills"
      onSkills={() => {}}
      chatLabel="Chat"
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

  it('is not a tab stop; its buttons are, in order', async () => {
    const user = userEvent.setup();
    render(list());
    expect(screen.getAllByRole('listitem')[0]).not.toHaveAttribute('tabindex');
    await user.tab();
    expect(screen.getByRole('button', { name: "Sam's skills" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Chat' })).toHaveFocus();
  });

  it('calls the skills and chat callbacks', async () => {
    const onSkills = vi.fn();
    const onChat = vi.fn();
    const user = userEvent.setup();
    render(list({ onSkills, onChat }));
    await user.click(screen.getByRole('button', { name: "Sam's skills" }));
    await user.click(screen.getByRole('button', { name: 'Chat' }));
    expect(onSkills).toHaveBeenCalledTimes(1);
    expect(onChat).toHaveBeenCalledTimes(1);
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

  it('keeps the actions in view at rest when actionsAlwaysVisible is set', () => {
    render(list({ actionsAlwaysVisible: true }));
    const row = screen.getByText('Sam').closest('li')!;
    expect(row).toHaveClass('ds-dept-row--actions-visible');
    expect(within(row).getByRole('button', { name: "Sam's skills" })).toBeVisible();
    expect(within(row).getByRole('button', { name: 'Chat' })).toBeVisible();
  });

  it('reveals the actions only on hover or focus by default', () => {
    render(list());
    expect(screen.getByText('Sam').closest('li')).not.toHaveClass('ds-dept-row--actions-visible');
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

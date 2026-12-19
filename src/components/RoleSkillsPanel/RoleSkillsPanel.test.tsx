import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RoleSkillsPanel } from './RoleSkillsPanel';
import type { RoleSkillsPanelProps } from './RoleSkillsPanel';

const props = (extra: Partial<RoleSkillsPanelProps> = {}): RoleSkillsPanelProps => ({
  open: true,
  inline: true,
  onClose: () => undefined,
  title: 'Skills: Research',
  closeLabel: 'Close',
  modeLabel: 'How Research uses skills',
  modes: [{ value: 'a', label: 'Assigned, plus others when useful', hint: 'Hint one.' }, { value: 'b', label: 'Only assigned', hint: 'Hint two.' }],
  mode: 'a',
  listLabel: 'Skills',
  countText: '1 of 20',
  skills: [{ id: 's', name: 'Weekly report', source: 'This org’s own', tokens: 'about 1,050 tokens', disconnectLabel: 'Disconnect Weekly report' }],
  totalText: 'Assigned skills add about 1,050 tokens to every chat with Research (estimate).',
  addHeading: 'Add skill',
  searchLabel: 'Search skills to add',
  candidates: [{ id: 'c', name: 'Meeting brief', actionLabel: 'Connect' }],
  closeButtonLabel: 'Close',
  ...extra,
});

describe('RoleSkillsPanel', () => {
  it('is a dialog with a mode group, the assigned list and the add list', async () => {
    const onDisconnect = vi.fn();
    render(<RoleSkillsPanel {...props({ onDisconnect })} />);
    expect(screen.getByRole('dialog', { name: 'Skills: Research' })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'How Research uses skills' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Skills' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Disconnect Weekly report' }));
    expect(onDisconnect).toHaveBeenCalledWith('s');
    expect(screen.getByRole('button', { name: 'Connect' })).toBeInTheDocument();
  });

  it('has no primary button: every button is quiet or an icon button', () => {
    const { container } = render(<RoleSkillsPanel {...props()} />);
    expect(container.querySelector('.ds-button--primary')).toBeNull();
  });

  it('disables every change in a closed org and says why', () => {
    render(<RoleSkillsPanel {...props({ closedNote: 'This org is closed, so nothing can be changed.' })} />);
    expect(screen.getByText('This org is closed, so nothing can be changed.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Disconnect Weekly report' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Connect' })).toBeDisabled();
  });

  it('shows the muted full line instead of a button, and the ask button when there is no Skill tool', () => {
    render(<RoleSkillsPanel {...props({ askLabel: 'Ask the chief of staff', candidates: [{ id: 'c', name: 'Meeting brief', actionLabel: 'Connect', blockedText: 'Full: disconnect one first.' }] })} />);
    expect(screen.getByText('Full: disconnect one first.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Connect' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Ask the chief of staff' })).toBeInTheDocument();
  });

  it('draws a decorative title avatar, an extended drift status, the clash and large plates in order, then error and note', async () => {
    const onSecondary = vi.fn();
    const onAction = vi.fn();
    render(
      <RoleSkillsPanel
        {...props({
          titleAvatar: <span data-testid="av">A</span>,
          drift: { heading: 'Out of step', text: 'Drift text.', actionLabel: 'Fix', busy: true, secondaryLabel: 'Ignore', onSecondary },
          clash: { text: 'Clash text.', where: 'In Design', useLabel: 'Use', copyLabel: 'Copy' },
          large: { text: 'Large text.', actionLabel: 'Add anyway', onAction, cancelLabel: 'Cancel' },
          error: 'Could not add it.',
          footerNote: 'Changes apply to new chats.',
        })}
      />,
    );
    expect(screen.getByTestId('av').closest('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.getByRole('dialog', { name: /Skills: Research/ })).toBeInTheDocument();
    expect(screen.getByText('Out of step')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ignore' }));
    expect(onSecondary).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Add anyway' }));
    expect(onAction).toHaveBeenCalled();
    const clash = screen.getByText('Clash text.');
    const large = screen.getByText('Large text.');
    expect(clash.compareDocumentPosition(large) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText('In Design')).toBeInTheDocument();
    expect(screen.getByText('Could not add it.')).toHaveAttribute('role', 'alert');
    expect(screen.getByText('Changes apply to new chats.')).toBeInTheDocument();
  });
});

describe('RoleSkillsPanel mode options', () => {
  it('disables one mode option and shows its note after the hint', () => {
    render(
      <RoleSkillsPanel
        open
        inline
        onClose={() => undefined}
        title="Skills: Research"
        closeLabel="Close"
        modeLabel="How Research uses skills"
        modes={[
          { value: 'a', label: 'Use assigned skills', hint: 'Only the list.', disabled: true, note: 'Needs the Skill tool.' },
          { value: 'b', label: 'Use any skill', hint: 'Anything.' },
        ]}
        mode="b"
        listLabel="Skills"
        countText="0 of 20"
        skills={[]}
        addHeading="Add skill"
        searchLabel="Find a skill"
        candidates={[]}
        closeButtonLabel="Close"
      />,
    );
    expect(screen.getByRole('radio', { name: /Use assigned skills/ })).toBeDisabled();
    expect(screen.getByText(/Needs the Skill tool\./)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Use any skill/ })).toBeEnabled();
  });
});

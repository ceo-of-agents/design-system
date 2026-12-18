import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConnectSkillDialog } from './ConnectSkillDialog';
import type { ConnectSkillDialogProps } from './ConnectSkillDialog';

const props = (extra: Partial<ConnectSkillDialogProps> = {}): ConnectSkillDialogProps => ({
  open: true,
  inline: true,
  onClose: () => undefined,
  title: 'Connect Weekly report',
  closeLabel: 'Close',
  intro: 'Choose who gets this skill.',
  searchLabel: 'Find an org or role',
  tree: { label: 'Orgs and roles', disclosureLabel: (n) => `Roles in ${n}`, orgs: [{ id: 'a', name: 'Acme', checked: 'mixed', open: true, roles: [{ id: 'r', name: 'Research', checked: true }] }] },
  summary: 'No changes yet',
  cancelLabel: 'Cancel',
  applyLabel: 'Apply',
  applyDisabled: true,
  ...extra,
});

describe('ConnectSkillDialog', () => {
  it('shows the tree, a polite summary and a disabled Apply until there is a change', () => {
    render(<ConnectSkillDialog {...props()} />);
    expect(screen.getByRole('dialog', { name: 'Connect Weekly report' })).toBeInTheDocument();
    expect(screen.getByRole('tree', { name: 'Orgs and roles' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('No changes yet');
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
    expect(screen.getByRole('searchbox', { name: 'Find an org or role' })).toBeInTheDocument();
  });

  it('draws name clash plates with both choices', async () => {
    const onUse = vi.fn();
    render(<ConnectSkillDialog {...props({ clashes: [{ id: 'c', text: 'Clash.', useLabel: 'Use the org’s skill', copyLabel: 'Copy as X', onUse }] })} />);
    await userEvent.click(screen.getByRole('button', { name: 'Use the org’s skill' }));
    expect(onUse).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Copy as X' })).toBeInTheDocument();
  });

  it('with no org shows the empty line and no Apply', () => {
    render(<ConnectSkillDialog {...props({ empty: { text: 'Create an org first to connect skills.', actionLabel: 'Create an org' } })} />);
    expect(screen.getByText('Create an org first to connect skills.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Apply' })).toBeNull();
    expect(screen.queryByRole('tree')).toBeNull();
  });
});

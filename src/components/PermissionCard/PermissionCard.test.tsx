import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { PermissionCard } from './PermissionCard';

const base = {
  title: 'Permission needed',
  summary: 'Run npm test',
  rule: { label: 'Rule to save', value: 'Bash(npm test:*)' },
  allowLabel: 'Allow',
  alwaysAllowLabel: 'Always allow',
  denyLabel: 'Deny',
  changeLabel: 'Change how this org asks for permission',
};

describe('PermissionCard', () => {
  it('fills only Allow and saves the edited rule with Always allow', async () => {
    const onAlways = vi.fn();
    const user = userEvent.setup();
    render(<PermissionCard {...base} onAlwaysAllow={onAlways} />);
    expect(screen.getByRole('heading', { name: 'Permission needed' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Allow' })).toHaveClass('ds-button--primary');
    expect(screen.getByRole('button', { name: 'Deny' })).toHaveClass('ds-button--quiet');
    const input = screen.getByLabelText('Rule to save');
    expect(input).toHaveValue('Bash(npm test:*)');
    await user.clear(input);
    await user.type(input, 'Bash(npm run:*)');
    await user.click(screen.getByRole('button', { name: 'Always allow' }));
    expect(onAlways).toHaveBeenCalledWith('Bash(npm run:*)');
  });

  it('moves focus to Allow only when asked, and leaves out the rule and link when absent', () => {
    const { rerender } = render(<PermissionCard {...base} />);
    expect(screen.getByRole('button', { name: 'Allow' })).not.toHaveFocus();
    rerender(<PermissionCard {...base} rule={undefined} changeLabel={undefined} autoFocus />);
    expect(screen.getByRole('button', { name: 'Allow' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Always allow' })).toBeNull();
    expect(screen.queryByText('Change how this org asks for permission')).toBeNull();
  });

  it('collapses to a system line once resolved', () => {
    render(<PermissionCard {...base} resolvedLabel="Permission: Bash(npm test:*)" />);
    expect(screen.getByText('Permission: Bash(npm test:*)')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('the unreadable variant offers to ask in the chat', async () => {
    const onAsk = vi.fn();
    const user = userEvent.setup();
    render(<PermissionCard {...base} unreadable={{ message: 'Could not show it.', askLabel: 'Ask in the chat instead', onAsk }} />);
    await user.click(screen.getByRole('button', { name: 'Ask in the chat instead' }));
    expect(onAsk).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Allow' })).toBeNull();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<PermissionCard {...base} />);
    await expectNoA11yViolations(container);
  });
});

describe('PermissionCard leaving', () => {
  it('fades out, is inert and hidden from assistive technology', () => {
    const { container } = render(
      <PermissionCard title="Permission needed" summary="Run npm test" allowLabel="Allow" denyLabel="Deny" leaving />,
    );
    const card = container.firstElementChild as HTMLElement;
    expect(card).toHaveClass('is-leaving');
    expect(card).toHaveAttribute('aria-hidden', 'true');
  });
});

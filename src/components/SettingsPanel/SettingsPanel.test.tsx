import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SettingsApplyBar, SettingsFacts, SettingsPanel } from './SettingsPanel';

const base = {
  label: 'Settings',
  title: 'Settings',
  backLabel: 'Back to app',
  orgLabel: 'Organization',
  orgs: [
    { id: 'acme', name: 'Acme' },
    { id: 'old', name: 'Old Co (folder not available)', available: false },
  ],
  orgId: 'acme',
  tabsLabel: 'Settings sections',
  tabs: [
    { id: 'general', label: 'General' },
    { id: 'about', label: 'About' },
  ],
  tab: 'general',
};

describe('SettingsPanel', () => {
  it('passes an org picture to the org tile', () => {
    const { container } = render(<SettingsPanel {...base} orgs={[{ id: 'acme', name: 'Acme', src: 'https://example.com/acme.png' }]} onTabChange={() => undefined} onBack={() => undefined} />);
    expect(container.querySelector('.ds-settings__org img')).toHaveAttribute('src', 'https://example.com/acme.png');
  });

  it('draws the org tile initials: the given two letters, else derived from the name', () => {
    const { container, rerender } = render(<SettingsPanel {...base} orgs={[{ id: 'acme', name: 'ACME', initials: 'AC' }]} onTabChange={() => undefined} onBack={() => undefined} />);
    expect(container.querySelector('.ds-settings__org .ds-avatar')?.textContent).toBe('AC');
    rerender(<SettingsPanel {...base} orgs={[{ id: 'acme', name: 'ACME' }]} onTabChange={() => undefined} onBack={() => undefined} />);
    expect(container.querySelector('.ds-settings__org .ds-avatar')?.textContent).toBe('A');
  });

  it('is a modal dialog with vertical tabs and a labelled tabpanel', () => {
    render(<SettingsPanel {...base} onTabChange={() => undefined} onBack={() => undefined}>content</SettingsPanel>);
    expect(screen.getByRole('dialog', { name: 'Settings' })).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical');
    expect(screen.getByRole('tabpanel', { name: 'General' })).toHaveTextContent('content');
    expect(screen.getByRole('heading', { level: 3, name: 'General' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Old Co (folder not available)' })).toBeDisabled();
    expect(screen.getByRole('tab', { name: 'General' })).toHaveFocus();
  });

  it('goes back on Escape and on the back button', async () => {
    const onBack = vi.fn();
    render(<SettingsPanel {...base} onTabChange={() => undefined} onBack={onBack} />);
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Back to app' }));
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it('shows a failed load with a retry', async () => {
    const onRetry = vi.fn();
    render(<SettingsPanel {...base} onTabChange={() => undefined} onBack={() => undefined} error={{ message: 'The rules could not be read: no access.', retryLabel: 'Try again', onRetry }} />);
    expect(screen.getByRole('alert')).toHaveTextContent('no access');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('calls the tab change', async () => {
    const onTabChange = vi.fn();
    render(<SettingsPanel {...base} onTabChange={onTabChange} onBack={() => undefined} />);
    await userEvent.click(screen.getByRole('tab', { name: 'About' }));
    expect(onTabChange).toHaveBeenCalledWith('about');
  });
});

describe('SettingsApplyBar', () => {
  it('shows the one filled button only while a change is pending', async () => {
    const onApply = vi.fn();
    const props = { note: 'Changes apply from the next message.', pendingNote: 'Apply now restarts chats.', applyLabel: 'Apply now', applyingLabel: 'Restarting…', onApply };
    const { rerender } = render(<SettingsApplyBar {...props} />);
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<SettingsApplyBar {...props} pending />);
    await userEvent.click(screen.getByRole('button', { name: 'Apply now' }));
    expect(onApply).toHaveBeenCalledOnce();
  });
});

describe('SettingsFacts', () => {
  it('reads a missing value as unknown', () => {
    render(<SettingsFacts unknownLabel="Unknown" facts={[{ id: 'a', label: 'App', value: '1.0.0' }, { id: 'b', label: 'Add-on' }]} />);
    expect(screen.getByText('Unknown')).toHaveClass('is-unknown');
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PrereqBanner } from './PrereqBanner';

const base = { title: 'Work is paused until this is fixed.', checkAgainLabel: 'Check again' };

describe('PrereqBanner', () => {
  it('is an alert with the title, one row per check and only quiet buttons', async () => {
    const onAction = vi.fn();
    const onCheckAgain = vi.fn();
    render(
      <PrereqBanner
        {...base}
        onCheckAgain={onCheckAgain}
        checks={[{ id: 'auth', text: 'Claude Code is not signed in.', actionLabel: 'Sign in', onAction }]}
      />,
    );
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Work is paused until this is fixed.');
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(document.querySelector('.ds-button--primary')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(onAction).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Check again' }));
    expect(onCheckAgain).toHaveBeenCalledOnce();
  });

  it('pairs a check with its command and a guide link', () => {
    render(
      <PrereqBanner
        {...base}
        checks={[
          {
            id: 'update',
            text: 'Claude Code is out of date.',
            command: { command: 'claude update', copyLabel: 'Copy command', copiedLabel: 'Copied', copyFailedLabel: 'Could not copy' },
            linkLabel: 'How to update Claude Code',
            linkHref: 'https://example.com/update',
          },
        ]}
      />,
    );
    expect(screen.getByText('claude update')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /How to update Claude Code/ })).toHaveAttribute('href', 'https://example.com/update');
  });
});

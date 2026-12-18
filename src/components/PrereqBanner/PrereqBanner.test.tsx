import { render, screen, within } from '@testing-library/react';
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

  it('with one problem puts its fix and "Check again" together on the title line, the fix first', () => {
    render(<PrereqBanner {...base} checks={[{ id: 'auth', text: 'Claude Code is not signed in.', actionLabel: 'Sign in' }]} />);
    const actions = document.querySelector('.ds-banner__actions') as HTMLElement;
    const names = within(actions)
      .getAllByRole('button')
      .map((b) => b.textContent);
    expect(names).toEqual(['Sign in', 'Check again']);
    expect(document.querySelector('.ds-prereq__list')?.querySelector('button')).toBeNull();
  });

  it('with several problems keeps each fix in its own row and only "Check again" on the title line', () => {
    render(
      <PrereqBanner
        {...base}
        checks={[
          { id: 'auth', text: 'Claude Code is not signed in.', actionLabel: 'Sign in' },
          { id: 'addon', text: 'The add-on is not installed.', actionLabel: 'Install' },
        ]}
      />,
    );
    const actions = document.querySelector('.ds-banner__actions') as HTMLElement;
    expect(within(actions).getAllByRole('button').map((b) => b.textContent)).toEqual(['Check again']);
    const list = document.querySelector('.ds-prereq__list') as HTMLElement;
    expect(within(list).getAllByRole('button').map((b) => b.textContent)).toEqual(['Sign in', 'Install']);
  });

  it('with one problem, a running fix and a running check each show their loading state on the title line', () => {
    render(
      <PrereqBanner
        {...base}
        checkingAgain
        checks={[{ id: 'addon', text: 'The add-on is not installed.', actionLabel: 'Install', actionLoadingLabel: 'Installing…', actionLoading: true }]}
      />,
    );
    const actions = document.querySelector('.ds-banner__actions') as HTMLElement;
    expect(within(actions).getByRole('button', { name: /Installing/ })).toBeInTheDocument();
    expect(within(actions).getByRole('button', { name: /Check again/ })).toHaveAttribute('aria-busy', 'true');
  });
});

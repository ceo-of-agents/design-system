import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CommandBox } from './CommandBox';

describe('CommandBox', () => {
  it('shows the command and reports a copy', async () => {
    const onCopy = vi.fn();
    render(<CommandBox command="claude auth login" copyLabel="Copy command" copiedLabel="Copied" copyFailedLabel="Could not copy" terminalLabel="Open Terminal" onCopy={onCopy} />);
    expect(screen.getByText('claude auth login')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Copy command' }));
    expect(onCopy).toHaveBeenCalledWith('claude auth login');
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open Terminal' })).toHaveClass('ds-button--ghost');
  });

  it('says so when copying fails', async () => {
    render(<CommandBox command="x" copyLabel="Copy command" copiedLabel="Copied" copyFailedLabel="Could not copy" onCopy={() => false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Copy command' }));
    expect(await screen.findByRole('button', { name: 'Could not copy' })).toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GetReadyScreen } from './GetReadyScreen';
import type { ReadyRow } from './GetReadyScreen';

const rows: ReadyRow[] = [
  { id: 'cc', tone: 'done', purpose: 'Claude Code: the engine that runs your chief of staff.', stateWord: 'Done' },
  {
    id: 'auth',
    tone: 'action',
    purpose: 'Signed in: your Claude account.',
    text: 'Not signed in yet.',
    stateWord: 'Needs your action',
    actions: [{ id: 'signin', label: 'Sign in' }],
  },
  { id: 'gh', tone: 'optional', purpose: 'GitHub: an online backup.', stateWord: 'Optional' },
];

const props = { title: 'Get ready', subtitle: 'Here is everything this app needs.', status: '1 thing left', checkAgainLabel: 'Check again' };

describe('GetReadyScreen', () => {
  it('names each mark with its state word and keeps one primary on the first row that needs you', async () => {
    const onCheckAgain = vi.fn();
    render(<GetReadyScreen {...props} rows={rows} onCheckAgain={onCheckAgain} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Get ready' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByRole('img', { name: 'Needs your action' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in' })).toHaveClass('ds-button--primary');
    expect(screen.getByRole('button', { name: 'Check again' })).toHaveClass('ds-button--quiet');
    expect(screen.getByRole('status')).toHaveTextContent('1 thing left');
    await userEvent.click(screen.getByRole('button', { name: 'Check again' }));
    expect(onCheckAgain).toHaveBeenCalledOnce();
  });

  it('makes Check again primary when no row has an action', () => {
    render(<GetReadyScreen {...props} status="Everything is ready." rows={[rows[0]!]} />);
    expect(screen.getByRole('button', { name: 'Check again' })).toHaveClass('ds-button--primary');
  });

  it('draws skeleton rows while the first check runs', () => {
    render(<GetReadyScreen {...props} rows={[]} loading loadingLabel="Checking…" />);
    expect(screen.getAllByRole('status')[0]).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('draws every icon mark at the ring size (20) in a box for the first line', () => {
    const { container } = render(<GetReadyScreen {...props} rows={rows} />);
    const marks = container.querySelectorAll('.ds-ready__mark');
    expect(marks.length).toBeGreaterThan(0);
    marks.forEach((mark) => {
      const icon = mark.querySelector('.ds-icon');
      if (icon) expect(icon).toHaveClass('ds-icon--20');
    });
  });
});

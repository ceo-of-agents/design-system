import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { WaitingCard } from '../WaitingCard/WaitingCard';
import type { WaitingCardProps } from '../WaitingCard/WaitingCard';
import { sampleLabels as labels } from '../WaitingCard/sample';
import { WaitingProblemCard } from '../WaitingProblemCard/WaitingProblemCard';
import { WaitingList } from './WaitingList';

const card = (title: string, primary = false): WaitingCardProps => ({
  kind: 'approve',
  title,
  avatar: { name: 'Research', kind: 'department' },
  kindLabel: 'Approve',
  labels,
  primary,
});

const common = {
  title: 'Waiting on you',
  countLabel: '2 waiting on you',
  focusViewLabel: 'Open focus view',
  focusViewShortcut: 'Cmd+Shift+F',
  emptyLabel: 'Nothing waiting on you',
};

describe('WaitingList', () => {
  it('is a section with a list of cards, a count badge and the focus view button', async () => {
    const onOpenFocusView = vi.fn();
    const user = userEvent.setup();
    render(
      <WaitingList {...common} count={2} onOpenFocusView={onOpenFocusView}>
        <WaitingCard {...card('First', true)} />
        <WaitingCard {...card('Second')} />
      </WaitingList>,
    );
    expect(screen.getByRole('img', { name: '2 waiting on you' })).toHaveTextContent('2');
    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    // One primary in the list: only the first card's affirmative action.
    expect(document.querySelectorAll('.ds-button--primary')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Open focus view' }));
    expect(onOpenFocusView).toHaveBeenCalled();
  });

  it('empty: the line "Nothing waiting on you" and no focus view button', () => {
    render(<WaitingList {...common} count={0} onOpenFocusView={() => undefined} />);
    expect(screen.getByText('Nothing waiting on you')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Open focus view' })).not.toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('only problem cards and no onOpenFocusView: the cards and the count, no focus view button', () => {
    const problem = (title: string) => (
      <WaitingProblemCard title={title} chipLabel="Scheduled" actions={[{ id: 'run', label: 'Run again', onClick: () => undefined }]} dismiss={{ label: 'Dismiss', onClick: () => undefined }} />
    );
    render(
      <WaitingList {...common} count={2}>
        {problem('First: the last run failed')}
        {problem('Second: the last run failed')}
      </WaitingList>,
    );
    expect(screen.getByRole('img', { name: '2 waiting on you' })).toHaveTextContent('2');
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Open focus view' })).not.toBeInTheDocument();
  });

  it('folds with its toggle and keeps the old-format hint under the cards', async () => {
    const user = userEvent.setup();
    render(
      <WaitingList {...common} count={1} oldFormatHint="These items have no action buttons.">
        <WaitingCard {...card('First')} />
      </WaitingList>,
    );
    expect(screen.getByText('These items have no action buttons.')).toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: /Waiting on you/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <WaitingList {...common} count={1} onOpenFocusView={() => undefined}>
        <WaitingCard {...card('First', true)} />
      </WaitingList>,
    );
    await expectNoA11yViolations(container);
  });
});

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { durationMs } from '../_internal/motion';
import { WaitingCard } from '../WaitingCard/WaitingCard';
import type { WaitingCardProps } from '../WaitingCard/WaitingCard';
import { sampleLabels as labels } from '../WaitingCard/sample';
import { WaitingList } from './WaitingList';

const card = (title: string): WaitingCardProps => ({ kind: 'approve', title, avatar: { name: 'Research', kind: 'department' }, kindLabel: 'Approve', labels });

const common = { title: 'Waiting on you', focusViewLabel: 'Open focus view', emptyLabel: 'Nothing waiting on you' };

/** The whole sequence in a list: approve one card, let the window end, the item leaves, the next card follows. */
function Host() {
  const [items, setItems] = useState(['First', 'Second']);
  const [leaving, setLeaving] = useState<string[]>([]);
  const left = items.length - leaving.length;
  return (
    <WaitingList {...common} count={left} countLabel={`${left} waiting on you`}>
      {items.map((title) => (
        <WaitingCard
          key={title}
          {...card(title)}
          onCommit={() => setLeaving((l) => [...l, title])}
          leaving={leaving.includes(title)}
          onLeft={() => setItems((all) => all.filter((t) => t !== title))}
        />
      ))}
    </WaitingList>
  );
}

describe('WaitingList motion', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('each card runs its own sequence: a new action on another card does not wait for the first', () => {
    vi.useFakeTimers();
    render(<Host />);
    const firstCard = screen.getByRole('article', { name: 'First' });
    const secondCard = screen.getByRole('article', { name: 'Second' });
    fireEvent.click(within(firstCard).getByRole('button', { name: 'Approve' }));
    act(() => {
      vi.advanceTimersByTime(durationMs('fast'));
    });
    fireEvent.click(within(secondCard).getByRole('button', { name: 'Decline' }));
    expect(within(firstCard).getByRole('status')).toHaveTextContent('Approving…');
    expect(within(secondCard).getByRole('status')).toHaveTextContent('Declining…');
  });

  it('the count updates once: it pops on a rise and crossfades on a fall; the last card leaves a still empty state', () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <WaitingList {...common} count={1} countLabel="1 waiting on you">
        <WaitingCard {...card('First')} />
      </WaitingList>,
    );
    const badge = screen.getByRole('img', { name: '1 waiting on you' });
    expect(badge).not.toHaveClass('is-popping');
    rerender(
      <WaitingList {...common} count={2} countLabel="2 waiting on you">
        <WaitingCard {...card('First')} />
        <WaitingCard {...card('Second')} />
      </WaitingList>,
    );
    expect(screen.getByRole('img', { name: '2 waiting on you' })).toHaveClass('is-popping');
    rerender(
      <WaitingList {...common} count={1} countLabel="1 waiting on you">
        <WaitingCard {...card('First')} />
      </WaitingList>,
    );
    expect(screen.getByRole('img', { name: '1 waiting on you' })).toHaveClass('is-fading');
    rerender(<WaitingList {...common} count={0} countLabel="0 waiting on you" />);
    const empty = screen.getByText('Nothing waiting on you').closest('p');
    expect(empty).toHaveClass('ds-fade-in');
  });

  it('approve, undo window, leave: the count falls once and the empty state appears after the last card left', () => {
    vi.useFakeTimers();
    render(<Host />);
    for (const name of ['First', 'Second']) {
      fireEvent.click(within(screen.getByRole('article', { name })).getByRole('button', { name: 'Approve' }));
      act(() => {
        vi.advanceTimersByTime(durationMs('undo'));
      });
      act(() => {
        vi.advanceTimersByTime(durationMs('fast') + durationMs('fold'));
      });
    }
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    expect(screen.getByText('Nothing waiting on you')).toBeInTheDocument();
  });
});

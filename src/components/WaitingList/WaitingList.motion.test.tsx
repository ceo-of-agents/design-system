import { readFileSync } from 'node:fs';
import { join } from 'node:path';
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

describe('WaitingList enter', () => {
  const list = (titles: string[]) => (
    <WaitingList {...common} count={titles.length} countLabel="waiting">
      {titles.map((t) => (
        <WaitingCard key={t} {...card(t)} />
      ))}
    </WaitingList>
  );

  it('cards there at mount do not enter; a card added later does, once', () => {
    const { container, rerender } = render(list(['First', 'Second']));
    expect(container.querySelectorAll('.ds-list-enter')).toHaveLength(0);
    rerender(list(['First', 'Second', 'Third']));
    const fresh = container.querySelectorAll('.ds-list-enter');
    expect(fresh).toHaveLength(1);
    act(() => {
      // The card's own animations end below the item: they do not take the class away.
      fresh[0]?.querySelector('.ds-waiting-card')?.dispatchEvent(new Event('animationend', { bubbles: true }));
    });
    expect(container.querySelectorAll('.ds-list-enter')).toHaveLength(1);
    act(() => {
      fresh[0]?.dispatchEvent(new Event('animationend'));
    });
    expect(container.querySelectorAll('.ds-list-enter')).toHaveLength(0);
  });

  it('a filter change moves no card; a card that arrives under the same filter still enters', () => {
    const filtered = (filterKey: string, titles: string[]) => (
      <WaitingList {...common} count={titles.length} countLabel="waiting" filterKey={filterKey}>
        {titles.map((t) => (
          <WaitingCard key={t} {...card(t)} />
        ))}
      </WaitingList>
    );
    const { container, rerender } = render(filtered('', ['First', 'Second', 'Third']), { reactStrictMode: true });
    const entering = () => container.querySelectorAll('.ds-list-enter');
    // Set, change, clear; then a filter that lets nothing through, and clear again.
    for (const [key, titles] of [
      ['a', ['First']],
      ['b', ['Second']],
      ['', ['First', 'Second', 'Third']],
      ['c', []],
      ['', ['First', 'Second', 'Third']],
      ['a', ['First']],
    ] as const) {
      rerender(filtered(key, [...titles]));
      expect(entering()).toHaveLength(0);
      rerender(filtered(key, [...titles]));
      expect(entering()).toHaveLength(0);
    }
    rerender(filtered('a', ['First', 'Fourth']));
    expect(entering()).toHaveLength(1);
    expect(entering()[0]).toHaveTextContent('Fourth');
  });

  it('a filter change finishes the marker of an active card at once; the first mount lets it draw', () => {
    const finish = vi.fn();
    Object.defineProperty(Element.prototype, 'getAnimations', { configurable: true, value: () => [{ finish }] });
    const active = (filterKey: string) => (
      <WaitingList {...common} count={1} countLabel="waiting" filterKey={filterKey}>
        <WaitingCard key="a" {...card('First')} active />
      </WaitingList>
    );
    const { rerender } = render(active(''), { reactStrictMode: true });
    expect(finish).not.toHaveBeenCalled();
    rerender(active('a'));
    expect(finish).toHaveBeenCalledTimes(1);
    rerender(active('a'));
    expect(finish).toHaveBeenCalledTimes(1);
    Reflect.deleteProperty(Element.prototype, 'getAnimations');
  });

  it('a card in the list does not slide in: the list opens its space (CSS)', () => {
    const css = readFileSync(join(__dirname, '../WaitingCard/WaitingCard.css'), 'utf8');
    expect(css).toContain('.ds-waiting-list__item > .ds-waiting-card { animation: none; }');
  });
});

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

describe('WaitingList leaving card, reduced motion', () => {
  const css = readFileSync(join(__dirname, 'WaitingList.css'), 'utf8');
  const reducedBlock = /@media \(prefers-reduced-motion: reduce\) \{((?:[^{}]*\{[^{}]*\})*)\s*\}/;

  /** jsdom resolves specificity and order but skips media queries, so the sheet is given as the browser reads it. */
  const transitionOfLeavingItem = (sheet: string) => {
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = sheet;
    const { container, unmount } = render(
      <WaitingList {...common} count={1} countLabel="waiting">
        <WaitingCard key="a" {...card('First')} leaving />
        <WaitingCard key="b" {...card('Second')} />
      </WaitingList>,
    );
    const { transition } = getComputedStyle(container.querySelector('.ds-waiting-list__item')!);
    unmount();
    style.remove();
    return transition;
  };

  it('the gap closes at once: the reduced-motion rule wins over the leaving rule', () => {
    expect(css).toMatch(reducedBlock);
    // Without the query the gap closes over the fold, after the fade.
    expect(transitionOfLeavingItem(css.replace(reducedBlock, ''))).toContain('margin');
    expect(transitionOfLeavingItem(css.replace(reducedBlock, '$1'))).toBe('none');
  });
});

import { createRef } from 'react';
import { composeStories } from '@storybook/react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../_internal/axe';
import { durationMs } from '../_internal/motion';
import { WaitingList } from '../WaitingList/WaitingList';
import * as stories from './WaitingProblemCard.stories';
import { WaitingProblemCard } from './WaitingProblemCard';
import type { WaitingProblemCardProps } from './WaitingProblemCard';

const title = 'Customer questions: the run of 08:30 failed';
const calls = () => ({ open: vi.fn(), again: vi.fn(), dismiss: vi.fn() });
const props = (c = calls()): WaitingProblemCardProps => ({
  title,
  actions: [
    { id: 'open', label: 'Open the full run', externalHint: 'opens in the browser', onClick: c.open },
    { id: 'again', label: 'Run again', onClick: c.again },
  ],
  dismiss: { label: 'Dismiss', onClick: c.dismiss },
});

describe('WaitingProblemCard', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each(Object.entries(composeStories(stories)))('story %s has no axe violations', async (_name, Story) => {
    const { container } = render(<Story />);
    await expectNoA11yViolations(container);
  });

  it('is an article named by its title, with quiet actions then a ghost Dismiss, each described by the title', async () => {
    const c = calls();
    const user = userEvent.setup();
    render(<WaitingProblemCard {...props(c)} />);
    expect(screen.getByRole('article', { name: title })).toHaveClass('ds-waiting-card', 'ds-waiting-problem');
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['Open the full run (opens in the browser)', 'Run again', 'Dismiss']);
    expect(buttons.map((b) => b.classList.contains('ds-button--ghost'))).toEqual([false, false, true]);
    expect(buttons.slice(0, 2).every((b) => b.classList.contains('ds-button--quiet'))).toBe(true);
    for (const button of buttons) expect(button).toHaveAccessibleDescription(title);
    // The external hint is part of the name; only that button has the mark.
    expect(screen.getByRole('button', { name: 'Open the full run (opens in the browser)' }).querySelector('.ds-icon')).toBeInTheDocument();
    expect(buttons[1]!.querySelector('.ds-icon')).not.toBeInTheDocument();
    for (const button of buttons) await user.click(button);
    expect([c.open, c.again, c.dismiss].map((f) => f.mock.calls.length)).toEqual([1, 1, 1]);
  });

  it('never clamps the title or the body, and has no kind, undo or reply', async () => {
    const user = userEvent.setup();
    const { container } = render(<WaitingProblemCard {...props()} body="It failed three times in a row." />);
    expect(container.querySelector('.is-clamped')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(title);
    expect(screen.getByText('It failed three times in a row.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Run again' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /undo|reply|show more/i })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(3);
  });

  it('draws the head only for an avatar or a chip', () => {
    const { container, rerender } = render(<WaitingProblemCard {...props()} />);
    expect(container.querySelector('.ds-waiting-card__head')).not.toBeInTheDocument();
    rerender(<WaitingProblemCard {...props()} chipLabel="Scheduled" />);
    expect(container.querySelector('.ds-waiting-card__head')).toHaveTextContent('Scheduled');
    rerender(<WaitingProblemCard {...props()} avatar={{ name: 'Nora', kind: 'department' }} />);
    expect(container.querySelector('.ds-waiting-card__head')).not.toBeEmptyDOMElement();
  });

  it('a busy action keeps focus, is aria-busy, shows its busy label and ignores presses', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<WaitingProblemCard title={title} actions={[{ id: 'p', label: 'Pause', busy: true, busyLabel: 'Pausing', onClick }]} />);
    const button = screen.getByRole('button', { name: 'Pausing' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it.each([
    ['with motion', false, durationMs('fast') + durationMs('fold')],
    ['under reduced motion', true, durationMs('frame')],
  ])('leaving %s calls onLeft once, and presses call nothing', (_case, reduced, ms) => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: reduced, media: '', addEventListener: () => undefined, removeEventListener: () => undefined })));
    vi.useFakeTimers();
    const c = calls();
    const onLeft = vi.fn();
    const { container } = render(<WaitingProblemCard {...props(c)} leaving onLeft={onLeft} />);
    expect(container.querySelector('article')).toHaveClass('is-leaving');
    for (const button of screen.getAllByRole('button')) fireEvent.click(button);
    expect([c.open, c.again, c.dismiss].map((f) => f.mock.calls.length)).toEqual([0, 0, 0]);
    act(() => {
      vi.advanceTimersByTime(ms - 1);
    });
    expect(onLeft).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(ms * 3);
    });
    expect(onLeft).toHaveBeenCalledTimes(1);
  });

  it('passes the ref, the class and other attributes, and sits in a WaitingList item', () => {
    const ref = createRef<HTMLElement>();
    render(
      <WaitingList title="Waiting on you" count={1} countLabel="1 waiting on you" focusViewLabel="Open focus view" emptyLabel="Nothing waiting on you">
        <WaitingProblemCard {...props()} ref={ref} className="extra" data-task="questions" compact />
      </WaitingList>,
    );
    const card = within(screen.getByRole('listitem')).getByRole('article');
    expect(ref.current).toBe(card);
    expect(card).toHaveClass('extra', 'ds-waiting-card--compact');
    expect(card).toHaveAttribute('data-task', 'questions');
  });
});

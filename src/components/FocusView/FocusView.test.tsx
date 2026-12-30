import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expectNoA11yViolations } from '../_internal/axe';
import { FocusView } from './FocusView';
import type { FocusItem, FocusViewLabels, FocusViewProps } from './FocusView';
import { sampleItems, sampleLabels } from './sample';

function Host(props: Partial<FocusViewProps> & { items?: FocusItem[]; labels?: FocusViewLabels; start?: number }) {
  const [index, setIndex] = useState(props.start ?? 0);
  return (
    <FocusView open items={sampleItems} labels={sampleLabels} onClose={() => undefined} {...props} index={index} onIndexChange={setIndex} undoWindowMs={4000} />
  );
}

describe('FocusView', () => {
  afterEach(() => vi.useRealTimers());

  it('is a modal dialog named "Waiting on you, focus view" and focuses the slide', () => {
    render(<Host />);
    const dialog = screen.getByRole('dialog', { name: 'Waiting on you, focus view' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    const slide = screen.getByRole('group', { name: '1 of 3: Approve the launch copy' });
    expect(slide).toHaveAttribute('aria-roledescription', 'slide');
    expect(slide).toHaveFocus();
  });

  it('shows a tag chip after the kind, a button only with a name and onTagClick', async () => {
    const onTagClick = vi.fn();
    const onClose = vi.fn();
    const user = userEvent.setup();
    const items = sampleItems.map((item, i) => (i === 0 ? { ...item, tagLabel: 'Beta launch', tagActionLabel: 'Open Beta launch' } : item));
    const { rerender } = render(<Host items={items} onClose={onClose} />);
    expect([...document.querySelectorAll('.ds-focus-view__meta .ds-chip')].map((c) => c.textContent)).toEqual(['Approve', 'Beta launch', 'High']);
    expect(screen.queryByRole('button', { name: 'Open Beta launch' })).not.toBeInTheDocument();
    rerender(<Host items={items} onClose={onClose} onTagClick={onTagClick} />);
    expect(screen.getByRole('button', { name: 'Open Beta launch' })).toHaveClass('ds-chip--outline');
    rerender(<Host items={items.map((item) => ({ ...item, tagColor: 'plum' }))} onClose={onClose} onTagClick={onTagClick} />);
    expect(screen.getByRole('button', { name: 'Open Beta launch' })).toHaveClass('ds-chip--stream-plum');
    rerender(<Host items={items} onClose={onClose} onTagClick={onTagClick} />);
    await user.click(screen.getByRole('button', { name: 'Open Beta launch' }));
    expect(onTagClick).toHaveBeenCalledExactlyOnceWith(items[0]);
    expect(onClose).not.toHaveBeenCalled();
    await expectNoA11yViolations(document.body);
  });

  it('draws a link chip per kind with its own icon', () => {
    render(<Host />);
    const chips = [...document.querySelectorAll('.ds-focus-view__link')];
    expect(chips.map((c) => c.textContent)).toEqual(['PR #4', 'Issue #12', 'launch-note.md', 'drafts', 'Release page']);
    const iconOf = (c: Element) => c.querySelector('svg')?.innerHTML;
    for (const c of chips) expect(c.querySelector('svg')).toHaveClass('ds-icon--12');
    expect(new Set(chips.map(iconOf)).size).toBe(5);
  });

  it('shows the head: Back, title, previous, position (hidden from assistive tech) and next', () => {
    render(<Host />);
    expect(screen.getByRole('button', { name: 'Back to app' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Waiting on you' })).toBeInTheDocument();
    expect(screen.getByText('1 of 3')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('button', { name: 'Previous item' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next item' })).toBeEnabled();
  });

  it('arrow keys, Home and End move between items from the slide, and focus lands on the new slide', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await user.keyboard('{ArrowRight}');
    const second = screen.getByRole('group', { name: '2 of 3: Pick a launch date' });
    expect(second).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('group', { name: '3 of 3: Send the weekly note' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Next item' })).toBeDisabled();
    await user.keyboard('{Home}');
    expect(screen.getByRole('group', { name: /^1 of 3/ })).toHaveFocus();
  });

  it('arrow keys do not move the item while an option has focus', async () => {
    const user = userEvent.setup();
    render(<Host start={1} />);
    screen.getByRole('button', { name: /Friday/ }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('group', { name: /^2 of 3/ })).toBeInTheDocument();
  });

  it('announces the open item politely and Esc closes', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<Host onClose={onClose} />);
    expect(screen.getAllByRole('status').some((el) => el.textContent === '1 of 3. Approve, Approve the launch copy, High.')).toBe(true);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('leaves urgency out of the announcement when it is normal', () => {
    const [, normal] = sampleItems;
    expect(normal?.urgency === 'high' || normal?.urgency === 'low').toBe(false);
    expect(sampleLabels.announce(2, 3, normal!)).toBe(`2 of 3. ${normal?.kindLabel}, ${normal?.title}.`);
  });

  it('an Approve item has Approve and Decline (quiet) and Reply (ghost) in the footer and no primary', () => {
    render(<Host />);
    expect(screen.getByRole('button', { name: 'Approve' })).toHaveClass('ds-button--quiet');
    expect(screen.getByRole('button', { name: 'Decline' })).toHaveClass('ds-button--quiet');
    expect(screen.getByRole('button', { name: 'Reply' })).toHaveClass('ds-button--ghost');
    expect(document.querySelectorAll('.ds-button--primary')).toHaveLength(0);
  });

  it('runs the approve sequence in the footer: strip with Undo and a draining bar, then Sent', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onAction = vi.fn();
    const onCommit = vi.fn();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { baseElement } = render(<Host onAction={onAction} onCommit={onCommit} />);
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(onAction).toHaveBeenCalledWith(sampleItems[0], { type: 'approve' });
    expect(screen.getByText('Approving Approve the launch copy…')).toBeInTheDocument();
    expect(baseElement.querySelector('.ds-progress--drain')).toBeInTheDocument();
    expect(screen.queryByText('Left and right arrows to move, Esc to close')).not.toBeInTheDocument();
    expect(screen.getAllByRole('status').some((el) => el.textContent === 'Approving Approve the launch copy. Undo available.')).toBe(true);
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(onCommit).toHaveBeenCalledWith(sampleItems[0], { type: 'approve' });
    expect(screen.getByText('Sent to Sam')).toBeInTheDocument();
    expect(baseElement.querySelector('.ds-progress--drain')).not.toBeInTheDocument();
  });

  it('Undo brings the footer actions back and calls onUndo', async () => {
    const onUndo = vi.fn();
    const user = userEvent.setup();
    render(<Host onUndo={onUndo} />);
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onUndo).toHaveBeenCalledWith(sampleItems[0], { type: 'approve' });
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
    expect(screen.getByText('Left and right arrows to move, Esc to close')).toBeInTheDocument();
  });

  it('a Decide item with options shows option rows in a named group and only Reply in the footer', async () => {
    const onAction = vi.fn();
    const user = userEvent.setup();
    render(<Host start={1} onAction={onAction} />);
    const group = screen.getByRole('group', { name: 'Options for Pick a launch date' });
    expect(within(group).getAllByRole('button')).toHaveLength(2);
    expect(within(group).getByText('Recommended')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Answer' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reply' })).toBeInTheDocument();
    expect(document.querySelectorAll('.ds-button--primary')).toHaveLength(0);
    await user.click(within(group).getByRole('button', { name: /Friday/ }));
    expect(onAction).toHaveBeenCalledWith(sampleItems[1], { type: 'option', key: 'A' });
  });

  it('Reply hands the item to the chat', async () => {
    const onReply = vi.fn();
    const user = userEvent.setup();
    render(<Host onReply={onReply} />);
    await user.click(screen.getByRole('button', { name: 'Reply' }));
    expect(onReply).toHaveBeenCalledWith(sampleItems[0]);
  });

  it('shows the empty state with a Close button that takes focus', () => {
    const onClose = vi.fn();
    render(<Host items={[]} onClose={onClose} />);
    expect(screen.getByText('Nothing waiting on you')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('a click on the dimmed area closes the sheet', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<Host onClose={onClose} />);
    await user.click(document.querySelector('.ds-focus-view-layer') as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Host inline />);
    await expectNoA11yViolations(container);
  });
});

describe('FocusView optional props (#43)', () => {
  const decide = (decision: Partial<NonNullable<FocusItem['decision']>> = {}): FocusItem => ({
    id: 'd', kind: 'decide', title: 'Pick one', avatar: { name: 'Robin' }, text: <span>Read <a href="#x">the note</a></span>,
    decision: { contextHeading: 'Context', context: 'Because', optionsHeading: 'Options', recommendationHeading: 'Recommendation', recommendation: 'Go', proposedBy: 'Proposed by Robin', ...decision },
  });

  it('draws item.text as given when it is rendered content', () => {
    render(<Host items={[decide()]} />);
    expect(screen.getByRole('link', { name: 'the note' })).toBeInTheDocument();
  });

  it('titleContent replaces the visible title; the slide keeps the plain title as its name', () => {
    render(<Host items={[{ ...decide(), titleContent: <>Pick <strong>one</strong> and <code>ship</code></> }]} />);
    const heading = screen.getByRole('heading', { level: 3 });
    expect(heading.querySelector('strong')).toHaveTextContent('one');
    expect(heading.querySelector('code')).toHaveTextContent('ship');
    expect(screen.getByRole('group', { name: /Pick one/ })).toBeInTheDocument();
  });

  it('hides the context and recommendation headings when their content is empty', () => {
    render(<Host items={[decide({ context: '', recommendation: null })]} />);
    expect(screen.queryByRole('heading', { name: 'Context' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Recommendation' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Options' })).toBeInTheDocument();
  });

  it('calls onAnswer for Answer and onReply for Reply; Answer falls back to onReply', async () => {
    const onAnswer = vi.fn();
    const onReply = vi.fn();
    const { unmount } = render(<Host items={[decide()]} onAnswer={onAnswer} onReply={onReply} />);
    await userEvent.click(screen.getByRole('button', { name: sampleLabels.answer }));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onReply).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: sampleLabels.reply }));
    expect(onReply).toHaveBeenCalledTimes(1);
    unmount();
    const onReply2 = vi.fn();
    render(<Host items={[decide()]} onReply={onReply2} />);
    await userEvent.click(screen.getByRole('button', { name: sampleLabels.answer }));
    expect(onReply2).toHaveBeenCalledTimes(1);
  });

  it('draws a Close icon button on the title line only with closeButton', async () => {
    const onClose = vi.fn();
    const { unmount } = render(<Host onClose={onClose} />);
    expect(screen.queryByRole('button', { name: sampleLabels.close })).toBeNull();
    unmount();
    const { baseElement } = render(<Host onClose={onClose} closeButton />);
    await userEvent.click(screen.getByRole('button', { name: sampleLabels.close }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await expectNoA11yViolations(baseElement);
  });

  it('decisionMissing says the card is not in the queue without a decision', () => {
    const { decision: _unused, ...bare } = sampleItems[1]!;
    void _unused;
    render(<Host items={[{ ...bare, decisionMissing: 'The decision card is not in the queue.' }]} />);
    expect(screen.getByText('The decision card is not in the queue.')).toBeInTheDocument();
  });
});

describe('FocusView long option text', () => {
  const long = 'Pubblicare subito la versione stabile su tutti i canali e avvisare tutti i clienti con un messaggio dedicato, senza attendere la conferma finale del team legale';
  const item: FocusItem = {
    id: 'long', kind: 'decide', kindLabel: 'Decide', title: 'Quando pubblicare', avatar: { name: 'Sam', kind: 'cos' },
    recommendedKey: 'A', recommendedLabel: 'Recommended', optionsLabel: 'Options',
    options: [{ key: 'A', label: long }, { key: 'B', label: 'Aspettare la prossima settimana' }],
    decision: { contextHeading: 'Context', context: 'Because', optionsHeading: 'Options', recommendationHeading: 'Recommendation', recommendation: 'A', proposedBy: 'Proposed by Sam' },
  };
  const css = (name: string) => readFileSync(join(__dirname, name), 'utf8');

  it('draws the label in its own wrapping cell, before the Recommended badge', () => {
    render(<Host items={[item]} />);
    const row = screen.getByRole('button', { name: new RegExp(long.slice(0, 20)) });
    expect(row.querySelector('.ds-focus-view__option-label')).toHaveTextContent(long);
    expect(row.lastElementChild).toHaveClass('ds-focus-view__recommended');
  });

  it('wraps: options break long words, flex children may shrink and the body never scrolls sideways', () => {
    const button = css('../Button/Button.css');
    const option = button.slice(button.indexOf('.ds-button--option {'), button.indexOf('.ds-button__letter'));
    expect(option).toMatch(/white-space: normal/);
    expect(option).toMatch(/overflow-wrap: anywhere/);
    expect(option).toMatch(/align-items: flex-start/);
    expect(option).toMatch(/height: auto/);
    const focus = css('FocusView.css');
    expect(focus).toMatch(/\.ds-focus-view__option-label \{[^}]*min-width: 0/);
    expect(focus).toMatch(/\.ds-focus-view__body \{[^}]*overflow-x: hidden/);
    expect(focus).toMatch(/\.ds-focus-view__slide \{[^}]*grid-template-columns: minmax\(0, 1fr\)[^}]*align-content: start/);
  });
});

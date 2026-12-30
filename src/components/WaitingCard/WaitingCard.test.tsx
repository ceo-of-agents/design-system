import { composeStories } from '@storybook/react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { MarkdownBody } from '../MarkdownBody/MarkdownBody';
import * as stories from './WaitingCard.stories';
import { WaitingCard } from './WaitingCard';
import type { WaitingCardProps } from './WaitingCard';
import { askOwner, hostileQuote, reportQuote, reportSource, sampleLabels as labels } from './sample';

const base: WaitingCardProps = {
  kind: 'approve',
  title: 'Approve the launch copy',
  body: 'The draft is ready for a last read.',
  status: 'Status: ready',
  avatar: { name: 'Research', kind: 'department' },
  kindLabel: 'Approve',
  labels,
};

describe('WaitingCard', () => {
  afterEach(() => vi.useRealTimers());

  it('is an article labelled by its title (h3) and lists Approve, Decline, Reply in order', () => {
    render(<WaitingCard {...base} primary />);
    expect(screen.getByRole('article', { name: 'Approve the launch copy' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Approve the launch copy');
    const names = screen.getAllByRole('button').map((b) => b.textContent);
    expect(names).toEqual(['Approve', 'Decline', 'Reply']);
    expect(screen.getByRole('button', { name: 'Approve' })).toHaveClass('ds-button--primary');
    expect(screen.getByRole('button', { name: 'Decline' })).toHaveClass('ds-button--quiet');
    expect(screen.getByRole('button', { name: 'Reply' })).toHaveClass('ds-button--ghost');
  });

  it('shows urgency, kind and age as words', () => {
    render(<WaitingCard {...base} urgency="high" urgencyLabel="High" ageLabel="2 d" overdue />);
    expect(screen.getByText('High')).toBeInTheDocument();
    expect(screen.getByText('2 d')).toHaveClass('is-overdue');
  });

  it('runs the approve sequence: pending with a check and Undo, then Sent to Sam', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onAction = vi.fn();
    const onCommit = vi.fn();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<WaitingCard {...base} onAction={onAction} onCommit={onCommit} undoWindowMs={4000} />);
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(onAction).toHaveBeenCalledWith({ type: 'approve' });
    expect(screen.getByRole('status')).toHaveTextContent('Approving…');
    expect(container.querySelector('.ds-waiting-card__check')).toBeInTheDocument();
    expect(container.querySelector('.ds-progress--drain')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveFocus();
    // The action buttons are out of the accessibility tree while pending.
    expect(screen.queryByRole('button', { name: 'Decline' })).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(onCommit).toHaveBeenCalledWith({ type: 'approve' });
    expect(screen.getByRole('status')).toHaveTextContent('Sent to Sam');
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
    expect(container.querySelector('.ds-progress--drain')).not.toBeInTheDocument();
  });

  it('Undo returns the actions and puts focus back on the action button', async () => {
    const onUndo = vi.fn();
    const user = userEvent.setup();
    render(<WaitingCard {...base} onUndo={onUndo} />);
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onUndo).toHaveBeenCalledWith({ type: 'approve' });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Approve' })).toHaveFocus();
  });

  it('Decline pends without a check', async () => {
    const user = userEvent.setup();
    const { container } = render(<WaitingCard {...base} />);
    await user.click(screen.getByRole('button', { name: 'Decline' }));
    expect(screen.getByRole('status')).toHaveTextContent('Declining…');
    expect(container.querySelector('.ds-waiting-card__check')).not.toBeInTheDocument();
  });

  it('Your task: Done pends with "Marking done…"', async () => {
    const user = userEvent.setup();
    render(<WaitingCard {...base} kind="task" kindLabel="Your task" />);
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByRole('status')).toHaveTextContent('Marking done…');
  });

  it('Decide: the first three options, then More options for the rest, then Reply', async () => {
    const user = userEvent.setup();
    const options = ['A', 'B', 'C', 'D'].map((key) => ({ key, label: `Choice ${key}` }));
    render(<WaitingCard {...base} kind="decide" kindLabel="Decide" options={options} />);
    expect(screen.queryByRole('button', { name: /Choice D/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'More options' }));
    expect(screen.getByRole('button', { name: /Choice D/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fewer options' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Choice B/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Sending option B…');
  });

  it('long options are listed as text and buttons read "Option {key}", named by that text then the label', () => {
    render(<WaitingCard {...base} kind="decide" kindLabel="Decide" longOptions options={[{ key: 'A', label: 'A very long label' }, { key: 'B', label: 'Another long label' }]} />);
    expect(screen.getByText('A. A very long label')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Option A: A very long label' })).toHaveTextContent('Option A');
  });

  it('Decide with fewer than two options shows Answer and Reply, and Answer does not start the window', async () => {
    const onAnswer = vi.fn();
    const user = userEvent.setup();
    render(<WaitingCard {...base} kind="decide" kindLabel="Decide" options={[{ key: 'A', label: 'Only' }]} onAnswer={onAnswer} />);
    await user.click(screen.getByRole('button', { name: 'Answer' }));
    expect(onAnswer).toHaveBeenCalled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('Show more is an expanded toggle', async () => {
    const user = userEvent.setup();
    render(<WaitingCard {...base} bodyOverflows />);
    const more = screen.getByRole('button', { name: 'Show more' });
    expect(more).toHaveAttribute('aria-expanded', 'false');
    await user.click(more);
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('a group has a toggle with aria-expanded and aria-controls and a named children group', async () => {
    const user = userEvent.setup();
    render(<WaitingCard {...base} kind="group" kindLabel="Group" title="Launch" groupCount={2} groupItems={<p>Child</p>} />);
    const toggle = screen.getByRole('button', { name: '2 items below' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('group', { name: 'Items under Launch' })).toHaveAttribute('id', toggle.getAttribute('aria-controls'));
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('bodyContent shows rich text with a link in place of body, and Show more still works', async () => {
    const user = userEvent.setup();
    render(<WaitingCard {...base} body={undefined} bodyContent={<>See <a href="https://example.com/spec">the spec</a> and <strong>reply</strong>.</>} bodyOverflows />);
    expect(screen.getByRole('link', { name: 'the spec' })).toHaveAttribute('href', 'https://example.com/spec');
    await user.click(screen.getByRole('button', { name: 'Show more' }));
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('titleContent replaces the visible title and names the article', () => {
    render(<WaitingCard {...base} titleContent={<em>Approve</em>} />);
    expect(screen.getByRole('article', { name: 'Approve' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3 }).querySelector('em')).not.toBeNull();
  });

  it('keeps the three-line clamp with inline Markdown in the title and the body', () => {
    const { container } = render(
      <WaitingCard
        {...base}
        body={undefined}
        titleContent={<MarkdownBody inline>Approve <strong>the</strong> copy</MarkdownBody>}
        bodyContent={<MarkdownBody inline>Read <code>notes.md</code> and <a href="https://example.com">the spec</a></MarkdownBody>}
      />,
    );
    const body = container.querySelector('.ds-waiting-card__body')!;
    expect(body).toHaveClass('is-clamped');
    expect(body.querySelector('.ds-markdown--inline code')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'the spec' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3 }).querySelector('strong')).not.toBeNull();
  });

  it('the avatar is optional and takes a colour and an icon', () => {
    const { container, rerender } = render(<WaitingCard {...base} avatar={undefined} />);
    expect(container.querySelector('.ds-avatar')).toBeNull();
    rerender(<WaitingCard {...base} avatar={{ name: 'Research', kind: 'department', color: '#336699', icon: 'check' }} />);
    expect(container.querySelector('.ds-avatar')).not.toBeNull();
  });

  it('a group card starts open by default, and groupDefaultOpen={true} opens an actionable parent', () => {
    const { rerender } = render(<WaitingCard {...base} kind="group" kindLabel="Group" groupCount={2} groupItems={<p>Child</p>} />);
    expect(screen.getByRole('button', { name: '2 items below' })).toHaveAttribute('aria-expanded', 'true');
    rerender(<WaitingCard {...base} groupCount={2} groupDefaultOpen groupItems={<p>Child</p>} />);
    expect(screen.getByRole('button', { name: '2 items below' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('groupDefaultOpen={false} starts the children closed and the toggle opens them', async () => {
    const user = userEvent.setup();
    render(<WaitingCard {...base} kind="group" kindLabel="Group" title="Launch" groupCount={2} groupDefaultOpen={false} groupItems={<p>Child</p>} />);
    const toggle = screen.getByRole('button', { name: '2 items below' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Child')).not.toBeVisible();
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Child')).toBeVisible();
  });

  it('a card with actions nests its children under it in a named group', async () => {
    const { container } = render(<WaitingCard {...base} groupCount={1} groupItems={<p>Child</p>} />);
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: '1 item below' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    const group = container.querySelector('[role="group"][aria-label="Items under Approve the launch copy"]') as HTMLElement;
    expect(toggle).toHaveAttribute('aria-controls', group.id);
    expect(group).not.toBeVisible();
    await userEvent.setup().click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(group).toBeVisible();
    expect(screen.getByRole('group', { name: 'Items under Approve the launch copy' })).toBe(group);
    expect(group).toHaveTextContent('Child');
    expect(group).toHaveClass('ds-waiting-card__children');
    await expectNoA11yViolations(container);
  });

  it('an openable card opens on a click outside its controls, and its title is a button', async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    render(<WaitingCard {...base} onOpen={onOpen} />);
    await user.click(screen.getByText('The draft is ready for a last read.'));
    expect(onOpen).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Reply' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Approve the launch copy' }));
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it('a neutral item has only Reply, as a quiet button', () => {
    render(<WaitingCard {...base} kind="neutral" kindLabel="" />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Reply' })).toHaveClass('ds-button--quiet');
  });

  it('disables the actions with the reason as a note', () => {
    render(<WaitingCard {...base} disabledReason="Not allowed in this org." />);
    expect(screen.getByRole('button', { name: 'Approve' })).toBeDisabled();
    expect(screen.getByText('Not allowed in this org.')).toBeInTheDocument();
  });

  it('calls onLeft once the content has faded and the slot closed', () => {
    vi.useFakeTimers();
    const onLeft = vi.fn();
    render(<WaitingCard {...base} leaving onLeft={onLeft} />);
    expect(onLeft).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(onLeft).toHaveBeenCalledTimes(1);
  });

  it('controlled pending shows the given state, runs no window of its own and resets without a remount', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onAction = vi.fn();
    const onCommit = vi.fn();
    const { rerender } = render(<WaitingCard {...base} pending={null} onAction={onAction} onCommit={onCommit} undoWindowMs={100} />);
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(onAction).toHaveBeenCalledWith({ type: 'approve' });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onCommit).not.toHaveBeenCalled();
    rerender(<WaitingCard {...base} pending={{ action: { type: 'approve' }, stage: 'undo' }} onAction={onAction} undoWindowMs={100} />);
    expect(screen.getByRole('status')).toHaveTextContent('Approving…');
    rerender(<WaitingCard {...base} pending={{ action: { type: 'approve' }, stage: 'sent' }} />);
    expect(screen.getByRole('status')).toHaveTextContent('Sent to Sam');
    rerender(<WaitingCard {...base} pending={null} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
  });

  it('a long text with no body clamps the title and Show more expands it', async () => {
    const user = userEvent.setup();
    const { container } = render(<WaitingCard {...base} body={undefined} bodyOverflows />);
    expect(container.querySelector('.ds-waiting-card__title-text')).toHaveClass('is-clamped');
    await user.click(screen.getByRole('button', { name: 'Show more' }));
    expect(container.querySelector('.ds-waiting-card__title-text')).not.toHaveClass('is-clamped');
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('onAvatarClick with avatarLabel makes the avatar a button that does not open the card', async () => {
    const user = userEvent.setup();
    const onAvatarClick = vi.fn();
    const onOpen = vi.fn();
    render(<WaitingCard {...base} onOpen={onOpen} onAvatarClick={onAvatarClick} avatarLabel="Change look" />);
    await user.click(screen.getByRole('button', { name: 'Change look' }));
    expect(onAvatarClick).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<WaitingCard {...base} primary urgency="high" urgencyLabel="High" ageLabel="today" />);
    await expectNoA11yViolations(container);
  });
});

describe('WaitingCard tag button', () => {
  const tagged: WaitingCardProps = { ...base, tagLabel: 'Beta launch', tagActionLabel: 'Open Beta launch' };

  it('makes the tag a button that opens what it names and not the card, by pointer and by keyboard', async () => {
    const onTagClick = vi.fn();
    const onOpen = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<WaitingCard {...tagged} onTagClick={onTagClick} onOpen={onOpen} urgency="high" urgencyLabel="High" />);
    const tag = screen.getByRole('button', { name: 'Open Beta launch' });
    expect(tag).toHaveTextContent('Beta launch');
    expect([...container.querySelectorAll('.ds-waiting-card__head .ds-chip')].map((c) => c.textContent)).toEqual(['Approve', 'Beta launch', 'High']);
    await user.click(tag);
    tag.focus();
    await user.keyboard('{Enter}');
    expect(onTagClick).toHaveBeenCalledTimes(2);
    expect(onOpen).not.toHaveBeenCalled();
    await expectNoA11yViolations(container);
  });

  it('fills the button with its stream color, and is a neutral outline without one', () => {
    const { rerender } = render(<WaitingCard {...tagged} onTagClick={() => undefined} />);
    expect(screen.getByRole('button', { name: 'Open Beta launch' })).toHaveClass('ds-chip--action', 'ds-chip--outline');
    rerender(<WaitingCard {...tagged} onTagClick={() => undefined} tagColor="lime" />);
    expect(screen.getByRole('button', { name: 'Open Beta launch' })).toHaveClass('ds-chip--stream-lime');
    expect(screen.getByRole('button', { name: 'Open Beta launch' })).not.toHaveClass('ds-chip--outline');
  });

  it('stays a plain chip without a handler or without a name', () => {
    const { rerender } = render(<WaitingCard {...tagged} tagColor="blue" />);
    expect(screen.queryByRole('button', { name: /Beta launch/ })).not.toBeInTheDocument();
    rerender(<WaitingCard {...tagged} onTagClick={() => undefined} tagActionLabel={undefined} />);
    expect(screen.queryByRole('button', { name: /Beta launch/ })).not.toBeInTheDocument();
    expect(screen.getByText('Beta launch').className).toBe('ds-chip ds-chip--neutral');
  });
});

describe('WaitingCard tag button line', () => {
  const tagged: WaitingCardProps = { ...base, tagLabel: 'Beta launch', tagActionLabel: 'Open Beta launch', onTagClick: () => undefined, ageLabel: '3 d' };
  // jsdom has no layout: the head is `head` wide, each other item of it 40, the label `text` wide, cut at the line.
  let head = 300;
  let text = 80;
  let resize: Array<() => void> = [];
  const line = (container: Element) => container.querySelector('.ds-waiting-card__tag')!;
  const tooltip = (container: Element) => line(container).querySelector('[role="tooltip"]')!;

  beforeEach(() => {
    head = 300;
    text = 80;
    resize = [];
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const width = this.matches('.ds-waiting-card__head') ? head : this.matches('.ds-chip--action') ? Math.min(text, head) : 40;
      return new DOMRect(0, 0, width, 20);
    });
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) {
      return this.matches('.ds-chip__label') ? text : 0;
    });
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (this: Element) {
      return this.matches('.ds-chip__label') ? Math.min(text, head) : 0;
    });
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resize.push(callback);
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const resizeTo = (width: number) => {
    head = width;
    act(() => resize.forEach((callback) => callback()));
  };

  it('is on the first line when the whole name fits there, else on the second, and follows the width', () => {
    // Avatar, kind and age are 40 each: with the 80 of the name the line needs 200.
    const { container } = render(<WaitingCard {...tagged} />);
    const button = screen.getByRole('button', { name: 'Open Beta launch' });
    expect(line(container)).toHaveClass('ds-waiting-card__tag--inline');
    button.focus();
    resizeTo(199);
    expect(line(container)).not.toHaveClass('ds-waiting-card__tag--inline');
    resizeTo(200);
    expect(line(container)).toHaveClass('ds-waiting-card__tag--inline');
    expect(screen.getByRole('button', { name: 'Open Beta launch' })).toBe(button);
    expect(button).toHaveFocus();
  });

  it('measures again when the urgency or the name changes', () => {
    head = 210;
    const { container, rerender } = render(<WaitingCard {...tagged} />);
    expect(line(container)).toHaveClass('ds-waiting-card__tag--inline');
    rerender(<WaitingCard {...tagged} urgency="high" urgencyLabel="High" />);
    expect(line(container)).not.toHaveClass('ds-waiting-card__tag--inline');
    text = 20;
    rerender(<WaitingCard {...tagged} urgency="high" urgencyLabel="High" tagLabel="Beta" />);
    expect(line(container)).toHaveClass('ds-waiting-card__tag--inline');
  });

  it('has a tooltip with the full name only when the name is cut', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    text = 400;
    const { container } = render(<WaitingCard {...tagged} />);
    expect(line(container)).not.toHaveClass('ds-waiting-card__tag--inline');
    await user.hover(screen.getByRole('button', { name: 'Open Beta launch' }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(tooltip(container)).not.toHaveAttribute('hidden');
    expect(tooltip(container)).toHaveTextContent('Beta launch');
    resizeTo(600);
    expect(tooltip(container)).toHaveAttribute('hidden');
    expect(tooltip(container)).toHaveTextContent('');
    vi.useRealTimers();
  });
});

describe('WaitingCard from a report', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const report: WaitingCardProps = { ...base, tagLabel: 'Scheduled', source: reportSource, quote: reportQuote, actions: [askOwner] };
  const texts = () => screen.getAllByRole('button').map((b) => b.textContent);
  const reportStories = Object.entries(composeStories(stories)).filter(([name]) => name.startsWith('FromReport'));

  it.each(reportStories)('story %s has no axe violations', async (_name, Story) => {
    const { container } = render(<Story />);
    await expectNoA11yViolations(container);
  });

  it('orders head, title, body, source, quote, status and foot, with the tag between kind and urgency', () => {
    const { container } = render(<WaitingCard {...report} urgency="high" urgencyLabel="High" />);
    const inner = container.querySelector('.ds-waiting-card__inner')!;
    expect([...inner.children].map((el) => el.classList[0])).toEqual([
      'ds-waiting-card__head',
      'ds-waiting-card__title',
      'ds-waiting-card__body-wrap',
      'ds-waiting-card__report',
      'ds-waiting-card__status',
      'ds-waiting-card__foot',
    ]);
    expect([...container.querySelectorAll('.ds-waiting-card__head .ds-chip')].map((c) => c.textContent)).toEqual(['Approve', 'Scheduled', 'High']);
  });

  it('shows the tag without a kind chip', () => {
    const { container } = render(<WaitingCard {...base} kind="neutral" tagLabel="Scheduled" />);
    expect([...container.querySelectorAll('.ds-chip')].map((c) => c.textContent)).toEqual(['Scheduled']);
  });

  it.each([
    ['approve', {}, ['Approve', 'Decline', 'Ask Leo', 'Reply']],
    ['task', {}, ['Done', 'Ask Leo', 'Reply']],
    ['neutral', {}, ['Ask Leo', 'Reply']],
    ['decide', {}, ['Answer', 'Ask Leo', 'Reply']],
    ['decide', { options: [{ key: 'A', label: 'One' }, { key: 'B', label: 'Two' }] }, ['A One', 'B Two', 'Ask Leo', 'Reply']],
    ['group', {}, ['Ask Leo', '0 items below']],
  ] as const)('%s: named actions come after the buttons of the kind and before Reply', (kind, extra, expected) => {
    render(<WaitingCard {...base} body={undefined} {...extra} options={'options' in extra ? [...extra.options] : undefined} kind={kind} actions={[askOwner]} />);
    expect(texts()).toEqual(expected);
  });

  it('draws a foot on a group card only when it has actions, above the children', () => {
    const { container, rerender } = render(<WaitingCard {...base} kind="group" groupItems={<span>child</span>} />);
    expect(container.querySelector('.ds-waiting-card__foot')).not.toBeInTheDocument();
    rerender(<WaitingCard {...base} kind="group" groupItems={<span>child</span>} actions={[askOwner]} />);
    const foot = container.querySelector('.ds-waiting-card__foot')!;
    expect(foot.nextElementSibling).toHaveClass('ds-waiting-card__group');
    expect(within(foot as HTMLElement).queryByRole('button', { name: 'Reply' })).not.toBeInTheDocument();
  });

  it('a named action calls its own handler and starts no undo window; a reason disables it', async () => {
    const onClick = vi.fn();
    const onAction = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<WaitingCard {...base} onAction={onAction} actions={[{ ...askOwner, onClick }]} />);
    await user.click(screen.getByRole('button', { name: 'Ask Leo' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onAction).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    rerender(<WaitingCard {...base} disabledReason="Not now." actions={[{ ...askOwner, onClick }]} />);
    expect(screen.getByRole('button', { name: 'Ask Leo' })).toBeDisabled();
  });

  it('a busy named action is aria-busy, shows its busy label and ignores presses', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<WaitingCard {...base} actions={[{ ...askOwner, onClick, busy: true, busyLabel: 'Asking' }]} />);
    const button = screen.getByRole('button', { name: 'Asking' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('a pending undo puts the named actions away with the others', async () => {
    const user = userEvent.setup();
    render(<WaitingCard {...report} />);
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(screen.queryByRole('button', { name: 'Ask Leo' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveFocus();
  });

  it('quotes the report as one text node, never as markup or a link', () => {
    const { container } = render(<WaitingCard {...report} quote={hostileQuote} source={undefined} />);
    const bdi = container.querySelector('blockquote > bdi')!;
    expect(bdi.childNodes).toHaveLength(1);
    expect(bdi.firstChild!.nodeType).toBe(Node.TEXT_NODE);
    expect(bdi.textContent).toBe(hostileQuote);
    expect(container.querySelector('blockquote b, blockquote a')).not.toBeInTheDocument();
  });

  it('attributes the quote to its source with figure, figcaption and blockquote', () => {
    const { container, rerender } = render(<WaitingCard {...report} />);
    const figure = container.querySelector('figure')!;
    expect(figure.querySelector(':scope > figcaption a')).toBeInTheDocument();
    expect(figure.querySelector('blockquote')).toHaveTextContent(reportQuote);
    rerender(<WaitingCard {...report} source={undefined} />);
    expect(container.querySelector('figure blockquote')).toBeInTheDocument();
    expect(container.querySelector('figcaption')).not.toBeInTheDocument();
    rerender(<WaitingCard {...report} quote={undefined} />);
    expect(container.querySelector('figure')).not.toBeInTheDocument();
    expect(container.querySelector('p.ds-waiting-card__source a')).toBeInTheDocument();
  });

  it('the source link leaves the app, says so, and does not open the card', async () => {
    const onOpen = vi.fn();
    const onClick = vi.fn((event?: unknown) => event);
    const user = userEvent.setup();
    render(<WaitingCard {...report} onOpen={onOpen} source={{ ...reportSource, onClick }} />);
    const link = screen.getByRole('link', { name: `${reportSource.label} (opens in the browser)` });
    expect(link).toHaveAttribute('href', reportSource.href);
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link.querySelector('.ds-icon')).toBeInTheDocument();
    await user.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('a source with no address is a link-styled button that does not open the card', async () => {
    const onOpen = vi.fn();
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<WaitingCard {...report} onOpen={onOpen} source={{ label: 'From Weekly numbers', onClick }} />);
    await user.click(screen.getByRole('button', { name: 'From Weekly numbers' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('a cut quote has its own Show more', async () => {
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.tagName === 'BLOCKQUOTE' ? 200 : 0;
    });
    const user = userEvent.setup();
    const { container } = render(<WaitingCard {...report} />);
    const quote = container.querySelector('blockquote')!;
    expect(quote).toHaveClass('is-clamped');
    const more = screen.getByRole('button', { name: 'Show more' });
    expect(more).toHaveAttribute('aria-controls', quote.id);
    await user.click(more);
    expect(quote).not.toHaveClass('is-clamped');
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('a quote hidden at first gets Show more when the observer fires, without a resizable shell', () => {
    let cut = false;
    const observed = new Map<Element, () => void>();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private fire: () => void) {}
        observe(el: Element) {
          observed.set(el, this.fire);
        }
        unobserve() {}
        disconnect() {}
      },
    );
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return cut && this.tagName === 'BLOCKQUOTE' ? 200 : 0;
    });
    const { container } = render(<WaitingCard {...report} />);
    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
    cut = true;
    act(() => observed.get(container.querySelector('blockquote')!)!());
    expect(screen.getByRole('button', { name: 'Show more' })).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it('works on a card nested in a group', () => {
    render(<WaitingCard {...base} kind="group" groupItems={<WaitingCard {...report} title="Child" />} />);
    const child = screen.getByRole('article', { name: 'Child' });
    expect(child).toHaveClass('ds-waiting-card--fluid');
    expect(within(child).getByRole('link')).toBeInTheDocument();
    expect(screen.getByRole('article', { name: base.title })).not.toHaveClass('ds-waiting-card--fluid');
  });

  it('without the new props adds no class and no element', () => {
    const { container } = render(<WaitingCard {...base} actions={[]} />);
    expect(container.querySelector('.ds-waiting-card--fluid, figure, blockquote, .ds-waiting-card__source, .ds-waiting-card__quote-wrap')).not.toBeInTheDocument();
    expect(container.querySelectorAll('.ds-chip')).toHaveLength(1);
  });
});

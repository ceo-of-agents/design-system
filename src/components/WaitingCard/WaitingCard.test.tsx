import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { MarkdownBody } from '../MarkdownBody/MarkdownBody';
import { WaitingCard } from './WaitingCard';
import type { WaitingCardProps } from './WaitingCard';
import { sampleLabels as labels } from './sample';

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

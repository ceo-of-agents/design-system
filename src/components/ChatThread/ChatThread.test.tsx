import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { ChatMessage, ChatThread, CommandMessage, DayDivider, HandoffCard, SystemLine, ThreadEmpty, TurnActivity } from './ChatThread';
import { readSrc } from '../../../test/css-helpers';

describe('avatar props reach Avatar (composites)', () => {
  it('HandoffCard and ChatMessage pass colour and iconNode through', () => {
    const { container } = render(
      <>
        <HandoffCard department="Research" title="t" avatar={{ color: '#336699', iconNode: <i data-testid="own-icon" /> }} />
        <ChatMessage author="assistant" name="Sam" time="10:00" avatar={{ kind: 'cos', color: '#336699' }}>Hi</ChatMessage>
      </>,
    );
    expect(screen.getByTestId('own-icon')).toBeInTheDocument();
    expect(container.querySelectorAll('.ds-avatar--custom').length).toBe(2);
  });
});

describe('ChatThread', () => {
  it('is a polite log named by its label and busy while streaming', () => {
    const { rerender } = render(<ChatThread label="Chat with Sam">text</ChatThread>);
    const log = screen.getByRole('log', { name: 'Chat with Sam' });
    expect(log).toHaveAttribute('aria-live', 'polite');
    expect(log).not.toHaveAttribute('aria-busy');
    rerender(<ChatThread label="Chat with Sam" busy>text</ChatThread>);
    expect(screen.getByRole('log')).toHaveAttribute('aria-busy', 'true');
  });

  it('draws the jump button when asked and names the new messages', async () => {
    const onJump = vi.fn();
    const user = userEvent.setup();
    render(
      <ChatThread label="Chat" jumpLabel="Jump to latest" jumpLabelWithNew="Jump to latest (new messages)" hasNewMessages forceJump onJump={onJump}>
        x
      </ChatThread>,
    );
    await user.click(screen.getByRole('button', { name: 'Jump to latest (new messages)' }));
    expect(onJump).toHaveBeenCalledTimes(1);
  });

  it('does not draw the jump button while the thread is at its end', () => {
    render(<ChatThread label="Chat" jumpLabel="Jump to latest">x</ChatThread>);
    expect(screen.queryByRole('button', { name: 'Jump to latest' })).not.toBeInTheDocument();
  });
});

describe('ChatMessage', () => {
  it('is an article named by its author, with the time as <time>', () => {
    render(
      <ChatMessage author="you" name="You" time="09:41" dateTime="2026-01-05T09:41">
        Hello
      </ChatMessage>,
    );
    const article = screen.getByRole('article', { name: 'You' });
    expect(article).toHaveClass('ds-chat-message--you');
    expect(article.querySelector('time')).toHaveAttribute('datetime', '2026-01-05T09:41');
  });

  it('a continuation row has no avatar or name line and keeps the time for hover and focus', () => {
    const { container } = render(
      <ChatMessage author="assistant" name="Sam" time="09:42" continuation>
        More
      </ChatMessage>,
    );
    expect(container.querySelector('.ds-chat-message__head')).not.toBeInTheDocument();
    expect(container.querySelector('.ds-chat-message__hover-time time')).toHaveTextContent('09:42');
  });

  it('an assistant follow-on row keeps the time in the actions row, under the content, never over it', () => {
    const { container, rerender } = render(
      <ChatMessage author="assistant" name="Sam" time="09:42" continuation>
        More
      </ChatMessage>,
    );
    // With no buttons the row is still there, so the time has space of its own.
    expect(container.querySelector('.ds-chat-message__tools > .ds-chat-message__hover-time')).toBeInTheDocument();
    expect(container.querySelector('.ds-chat-message__tools')).not.toHaveClass('has-actions');
    rerender(
      <ChatMessage author="assistant" name="Sam" time="09:42" continuation onReply={() => {}} replyLabel="Reply">
        More
      </ChatMessage>,
    );
    const tools = container.querySelector('.ds-chat-message__tools') as HTMLElement;
    expect(tools).toHaveClass('has-actions');
    // After the button, so the button does not move between follow-on and first rows.
    expect(tools.querySelector('.ds-tooltip-anchor')?.nextElementSibling).toBe(tools.querySelector('.ds-chat-message__hover-time'));
  });

  it('a user follow-on row puts the time and the actions beside the bubble', () => {
    const { container, rerender } = render(
      <ChatMessage author="you" name="You" time="09:42" continuation>
        More
      </ChatMessage>,
    );
    const bubble = () => container.querySelector('.ds-chat-message__bubble') as HTMLElement;
    expect(bubble().querySelector(':scope > .ds-chat-message__hover-time time')).toHaveTextContent('09:42');
    expect(container.querySelector('.ds-chat-message__tools')).not.toBeInTheDocument();
    rerender(
      <ChatMessage author="you" name="You" time="09:42" continuation onReply={() => {}} replyLabel="Reply">
        More
      </ChatMessage>,
    );
    expect([...bubble().children].map((el) => el.className)).toEqual(['ds-chat-message__body', 'ds-chat-message__hover-time', 'ds-chat-message__tools']);
    const css = readSrc('components/ChatThread/ChatThread.css');
    expect(css).toContain('inset-inline-end: calc(100% + var(--space-8))');
  });

  it('shows the delivery states: queued (one tick, Stop and replace), taken (two ticks), withdrawn (a word)', async () => {
    const onStop = vi.fn();
    const user = userEvent.setup();
    const { rerender, container } = render(
      <ChatMessage author="you" name="You" delivery={{ state: 'queued', label: 'Sent. Waiting in the queue.' }} onStopAndReplace={onStop} stopAndReplaceLabel="Stop and replace">
        Hi
      </ChatMessage>,
    );
    const sent = screen.getByRole('img', { name: 'Sent. Waiting in the queue.' });
    expect(sent).toHaveAttribute('viewBox', '0 0 16 10');
    expect(sent).not.toHaveClass('is-read');
    expect(container.querySelector('.ds-chat-message__body')).toContainElement(sent);
    await user.click(screen.getByRole('button', { name: 'Stop and replace' }));
    expect(onStop).toHaveBeenCalledTimes(1);
    rerender(
      <ChatMessage author="you" name="You" delivery={{ state: 'taken', label: 'Read.' }} onStopAndReplace={onStop} stopAndReplaceLabel="Stop and replace">
        Hi
      </ChatMessage>,
    );
    expect(screen.getByRole('img', { name: 'Read.' })).toHaveClass('is-read', 'ds-icon--16');
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Stop and replace' })).not.toBeInTheDocument();
    rerender(
      <ChatMessage author="you" name="You" delivery={{ state: 'withdrawn', label: 'Withdrawn' }}>
        Hi
      </ChatMessage>,
    );
    expect(container.querySelector('.ds-chat-message__withdrawn')).toHaveTextContent('Withdrawn');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(container.querySelector('.ds-chat-message__delivery')).not.toBeInTheDocument();
  });

  it('an assistant message has a copy button', async () => {
    const onCopy = vi.fn();
    const user = userEvent.setup();
    render(
      <ChatMessage author="assistant" name="Sam" onCopy={onCopy} copyLabel="Copy message">
        Reply
      </ChatMessage>,
    );
    await user.click(screen.getByRole('button', { name: 'Copy message' }));
    expect(onCopy).toHaveBeenCalled();
  });
});

describe('CommandMessage', () => {
  const base = { name: 'You', intro: 'You ran a command', command: 'ls', outputLabel: 'Command output', noOutputLabel: 'No output.' };
  it('shows the command, a focusable labelled output and a failed status', () => {
    render(<CommandMessage {...base} output="a.txt" status="Failed with exit code 1" failed />);
    expect(screen.getByText('! ls')).toBeInTheDocument();
    expect(screen.getByLabelText('Command output')).toHaveAttribute('tabindex', '0');
    expect(screen.getByText('Failed with exit code 1')).toHaveClass('is-failed');
  });
  it('says "No output." when empty and offers Stop while it runs', async () => {
    const onStop = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<CommandMessage {...base} output="" status="Done" />);
    expect(screen.getByText('No output.')).toBeInTheDocument();
    rerender(<CommandMessage {...base} running runningLabel="Running…" stopLabel="Stop" onStop={onStop} />);
    expect(screen.queryByLabelText('Command output')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onStop).toHaveBeenCalled();
  });
});

describe('TurnActivity', () => {
  it('announces the phase and hides the timer from assistive technology', () => {
    render(<TurnActivity state="live" phase="Reading notes.md" timer="0:14" />);
    expect(screen.getByRole('status')).toHaveTextContent('Reading notes.md');
    expect(screen.getByText('0:14')).toHaveAttribute('aria-hidden', 'true');
  });
  it('done: a toggle with aria-expanded and aria-controls opens the step list', async () => {
    const user = userEvent.setup();
    render(<TurnActivity state="done" summary="2 steps, 0:14" stepsLabel="Steps" steps={[{ text: 'Reading', detail: 'a.md' }, { text: 'Writing', failed: true }]} failedLabel="Failed" />);
    const toggle = screen.getByRole('button', { name: '2 steps, 0:14' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(within(screen.getByRole('list', { name: 'Steps' })).getAllByRole('listitem')).toHaveLength(2);
  });
  it('done: the step list stays mounted when closed so the fold can close; the folded wrapper is inert', async () => {
    const user = userEvent.setup();
    const { container } = render(<TurnActivity state="done" summary="1 step" stepsLabel="Steps" steps={[{ text: 'Reading' }]} />);
    const fold = container.querySelector('.ds-turn-activity__fold')!;
    expect(fold).toHaveAttribute('inert');
    expect(fold).not.toHaveClass('is-open');
    await user.click(screen.getByRole('button', { name: '1 step' }));
    expect(fold).toHaveClass('is-open');
    expect(fold).not.toHaveAttribute('inert');
    await user.click(screen.getByRole('button', { name: '1 step' }));
    expect(fold).not.toHaveClass('is-open');
    expect(fold).toHaveAttribute('inert');
    expect(screen.getByRole('button', { name: '1 step' })).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('Other rows', () => {
  it('draws a handoff card with its title and older-note line', () => {
    render(<HandoffCard department="Research" title="Research handed over: Market notes" note="Taken from an earlier note" />);
    expect(screen.getByRole('article', { name: 'Research handed over: Market notes' })).toHaveTextContent('Taken from an earlier note');
  });
  it('draws a system line, a day divider and the empty thread suggestions', async () => {
    const onSuggest = vi.fn();
    const user = userEvent.setup();
    render(
      <div>
        <SystemLine>Context compacted.</SystemLine>
        <DayDivider label="Tuesday 17 December" />
        <ThreadEmpty title="Start with a question for Sam" suggestions={['What is waiting on me?']} suggestionsLabel="Suggestions" onSuggest={onSuggest} />
      </div>,
    );
    expect(screen.getByText('Context compacted.')).toBeInTheDocument();
    expect(screen.getByRole('separator', { name: 'Tuesday 17 December' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'What is waiting on me?' }));
    expect(onSuggest).toHaveBeenCalledWith('What is waiting on me?');
  });
  it('a session divider is a tab stop', async () => {
    const user = userEvent.setup();
    render(<DayDivider label="New session, 17 December" tabStop tooltip="New session, read at 09:00" />);
    await user.tab();
    expect(screen.getByText('New session, 17 December')).toHaveFocus();
  });
});

it('has no detectable accessibility violations', async () => {
  const { container } = render(
    <ChatThread label="Chat with Sam">
      <DayDivider label="Tuesday 17 December" />
      <ChatMessage author="you" name="You" time="09:41" delivery={{ state: 'taken', label: 'Read.' }}>
        Hello
      </ChatMessage>
      <ChatMessage author="assistant" name="Sam" time="09:42" onCopy={() => undefined} copyLabel="Copy message">
        Hi there
      </ChatMessage>
      <TurnActivity state="done" summary="1 step" stepsLabel="Steps" steps={[{ text: 'Reading' }]} />
    </ChatThread>,
  );
  await expectNoA11yViolations(container);
});

describe('avatar click hook', () => {
  it('draws no avatar button when onAvatarClick is not set', () => {
    render(
      <>
        <ChatMessage author="assistant" name="Sam">Hi</ChatMessage>
        <HandoffCard department="Design" title="Design handed over: logo" />
      </>,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it.each(['click', 'enter', 'space'] as const)('ChatMessage avatar fires on %s', async (how) => {
    const onAvatarClick = vi.fn();
    const user = userEvent.setup();
    render(
      <ChatMessage author="assistant" name="Sam" onAvatarClick={onAvatarClick} avatarLabel="Open Sam's look">
        Hi
      </ChatMessage>,
    );
    const button = screen.getByRole('button', { name: "Open Sam's look" });
    if (how === 'click') await user.click(button);
    else {
      button.focus();
      await user.keyboard(how === 'enter' ? '{Enter}' : ' ');
    }
    expect(onAvatarClick).toHaveBeenCalledTimes(1);
  });

  it.each(['click', 'enter', 'space'] as const)('HandoffCard avatar fires on %s', async (how) => {
    const onAvatarClick = vi.fn();
    const user = userEvent.setup();
    render(<HandoffCard department="Design" title="Design handed over: logo" onAvatarClick={onAvatarClick} avatarLabel="Open Design's look" />);
    const button = screen.getByRole('button', { name: "Open Design's look" });
    if (how === 'click') await user.click(button);
    else {
      button.focus();
      await user.keyboard(how === 'enter' ? '{Enter}' : ' ');
    }
    expect(onAvatarClick).toHaveBeenCalledTimes(1);
  });

  it('the CEO message avatar is a button too', async () => {
    const onAvatarClick = vi.fn();
    const user = userEvent.setup();
    render(
      <ChatMessage author="you" name="You" onAvatarClick={onAvatarClick} avatarLabel="Open your look">
        Hi
      </ChatMessage>,
    );
    await user.click(screen.getByRole('button', { name: 'Open your look' }));
    expect(onAvatarClick).toHaveBeenCalledTimes(1);
  });
});

describe('ChatThread gaps', () => {
  it('hands out the scroller and follows the width with the compact gutter', () => {
    const ref = { current: null as HTMLDivElement | null };
    const { container, rerender } = render(<ChatThread label="Chat" scrollerRef={ref}>text</ChatThread>);
    expect(ref.current).toBe(screen.getByRole('log'));
    expect(container.firstChild).not.toHaveClass('is-compact');
    rerender(<ChatThread label="Chat" compact>text</ChatThread>);
    expect(container.firstChild).toHaveClass('is-compact');
  });

  it('shows Copied after a copy, offers Reply, and skips the enter animation for instant rows', async () => {
    const user = userEvent.setup();
    const onCopy = vi.fn();
    const onReply = vi.fn();
    render(
      <ChatMessage author="assistant" name="Sam" instant nameTooltip="Sonnet" onCopy={onCopy} copyLabel="Copy" copiedLabel="Copied" onReply={onReply} replyLabel="Reply">
        Hello
      </ChatMessage>,
    );
    expect(screen.getByRole('article')).not.toHaveClass('ds-enter');
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(onCopy).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reply' }));
    expect(onReply).toHaveBeenCalled();
  });

  it('shows a per-sender avatar in a step and keeps the alert for a failed one', () => {
    const { container } = render(
      <TurnActivity state="done" summary="2 steps" defaultOpen steps={[{ text: 'Asked Legal', avatar: { name: 'Legal', kind: 'department' } }, { text: 'Failed', failed: true, avatar: { name: 'Legal' } }]} />,
    );
    expect(container.querySelectorAll('.ds-turn-activity__step .ds-avatar')).toHaveLength(1);
  });
});

describe('ChatThread jump button exit', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('sinks inert with its tooltip closed, then unmounts', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<ChatThread label="Chat" jumpLabel="Jump to latest" forceJump>x</ChatThread>);
    expect(container.querySelector('.ds-chat-thread__jump')).toBeInTheDocument();
    rerender(<ChatThread label="Chat" jumpLabel="Jump to latest">x</ChatThread>);
    const jump = container.querySelector('.ds-chat-thread__jump') as HTMLElement;
    expect(jump).toHaveClass('is-leaving');
    expect(jump).toHaveAttribute('inert');
    act(() => void vi.advanceTimersByTime(140));
    expect(container.querySelector('.ds-chat-thread__jump')).toBeNull();
  });

  it('coming back while it leaves keeps the button and drops the exit', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<ChatThread label="Chat" jumpLabel="Jump to latest" forceJump>x</ChatThread>);
    rerender(<ChatThread label="Chat" jumpLabel="Jump to latest">x</ChatThread>);
    act(() => void vi.advanceTimersByTime(60));
    rerender(<ChatThread label="Chat" jumpLabel="Jump to latest" forceJump>x</ChatThread>);
    const jump = container.querySelector('.ds-chat-thread__jump') as HTMLElement;
    expect(jump).not.toHaveClass('is-leaving');
    expect(jump).toHaveClass('is-back');
    act(() => void vi.advanceTimersByTime(500));
    expect(container.querySelector('.ds-chat-thread__jump')).toBeInTheDocument();
  });

  it('moves focus to the log when the button is pressed', async () => {
    const user = userEvent.setup();
    render(<ChatThread label="Chat" jumpLabel="Jump to latest" forceJump>x</ChatThread>);
    await user.click(screen.getByRole('button', { name: 'Jump to latest' }));
    expect(screen.getByRole('log')).toHaveFocus();
  });

  it('leaves focus where onJump put it', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Composer</button>
        <ChatThread label="Chat" jumpLabel="Jump to latest" forceJump onJump={() => screen.getByRole('button', { name: 'Composer' }).focus()}>x</ChatThread>
      </>,
    );
    await user.click(screen.getByRole('button', { name: 'Jump to latest' }));
    expect(screen.getByRole('button', { name: 'Composer' })).toHaveFocus();
  });
});

describe('ChatMessage inline ticks', () => {
  const css = readFileSync(join(__dirname, 'ChatThread.css'), 'utf8');
  const delivery = { state: 'taken' as const, label: 'Read.' };

  it.each([
    ['a short single line', 'Hi'],
    ['a long wrapping text', 'A long message that wraps over several lines. '.repeat(6)],
    ['a text whose last line fills the bubble', 'x'.repeat(200)],
  ])('keeps the ticks after the text, inside the same bubble: %s', (_name, text) => {
    const { container } = render(
      <ChatMessage author="you" name="You" delivery={delivery}>
        {text}
      </ChatMessage>,
    );
    const body = container.querySelector('.ds-chat-message__body') as HTMLElement;
    const textEl = body.querySelector('.ds-chat-message__text') as HTMLElement;
    const ticks = screen.getByRole('img', { name: 'Read.' });
    expect(textEl).toHaveTextContent(text.trim());
    expect(body).toContainElement(ticks);
    expect(textEl.compareDocumentPosition(ticks) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('reserves the ticks width with an inline-block spacer and places the ticks bottom right of the bubble', () => {
    expect(css).toMatch(/\.ds-chat-message--you \.ds-chat-message__body\.has-ticks \{ position: relative; \}/);
    expect(css).toMatch(/\.ds-chat-message__text::after \{[^}]*display: inline-block;[^}]*width: calc\(var\(--space-16\) \+ var\(--space-8\)\)/);
    expect(css).toMatch(/\.ds-chat-message__ticks \{[^}]*position: absolute;[^}]*inset-inline-end: var\(--space-16\);[^}]*inset-block-end: var\(--space-12\)/);
  });

  it('lets the thread scroller span the full width, with the message column centred inside it', () => {
    expect(css).toMatch(/\.ds-chat-thread__scroll \{[^}]*flex: 1;[^}]*overflow-y: auto/);
    expect(css).toMatch(/\.ds-chat-thread__content \{[^}]*max-width: var\(--size-chat-max\);[^}]*margin: 0 auto/);
  });
});

describe('ChatMessage with attachments and no text', () => {
  const above = <img alt="chart.png" />;
  const q = (c: HTMLElement, s: string) => c.querySelector(s) as HTMLElement | null;

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['false', false],
    ['an empty string', ''],
    ['only white space', ' \n '],
  ])('draws no bubble, the attachments take its place: %s', (_name, text) => {
    const { container } = render(
      <ChatMessage author="you" name="You" above={above}>
        {text}
      </ChatMessage>,
    );
    expect(q(container, '.ds-chat-message__body')).toBeNull();
    expect(q(container, '.ds-chat-message__bubble.is-bare')).toContainElement(screen.getByRole('img', { name: 'chart.png' }));
  });

  it('keeps the actions and the time beside the attachments, and the ticks below them', () => {
    const { container } = render(
      <ChatMessage author="you" name="You" time="09:41" continuation above={above} delivery={{ state: 'taken', label: 'Read.' }} onReply={() => {}} replyLabel="Reply">
        {''}
      </ChatMessage>,
    );
    const bare = q(container, '.ds-chat-message__bubble.is-bare')!;
    expect(bare).toContainElement(screen.getByRole('button', { name: 'Reply' }));
    expect(bare).toContainElement(q(container, '.ds-chat-message__hover-time'));
    const ticks = screen.getByRole('img', { name: 'Read.' });
    expect(q(container, '.ds-chat-message__delivery-note')).toContainElement(ticks);
    expect(ticks).toHaveClass('is-read');
    expect(bare).not.toContainElement(ticks);
  });

  it('queued keeps Stop and replace beside its tick; withdrawn keeps the word and no tick', () => {
    const { rerender } = render(<ChatMessage author="you" name="You" above={above} delivery={{ state: 'queued', label: 'Queued.' }} onStopAndReplace={() => {}} stopAndReplaceLabel="Stop and replace" />);
    expect(screen.getByRole('button', { name: 'Stop and replace' }).parentElement).toContainElement(screen.getByRole('img', { name: 'Queued.' }));
    rerender(<ChatMessage author="you" name="You" above={above} delivery={{ state: 'withdrawn', label: 'Withdrawn' }} />);
    expect(screen.getByText('Withdrawn')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Queued.' })).not.toBeInTheDocument();
  });

  it('keeps the body with text, without attachments, and for an assistant', () => {
    for (const props of [{ author: 'you' as const, above, children: 'Hi' }, { author: 'you' as const }, { author: 'assistant' as const, above, children: '' }]) {
      const { container, unmount } = render(<ChatMessage name="Sam" {...props} />);
      expect(q(container, '.ds-chat-message__body')).not.toBeNull();
      expect(q(container, '.is-bare')).toBeNull();
      unmount();
    }
  });
});

describe('ChatMessage actions', () => {
  const copy = { copyLabel: 'Copy message', copiedLabel: 'Copied', copyFailedLabel: 'Could not copy' };
  const icon = (button: HTMLElement) => button.querySelector('svg')?.outerHTML;

  it.each(['assistant', 'you'] as const)('%s: Copy then Reply, at size md with a 16 px icon', (author) => {
    render(
      <ChatMessage author={author} name="Sam" onCopy={() => {}} {...copy} onReply={() => {}} replyLabel="Reply to Sam">
        Hello <a href="#x">link</a>
      </ChatMessage>,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['Copy message', 'Reply to Sam']);
    buttons.forEach((b) => {
      expect(b).toHaveClass('ds-icon-button--md', 'ds-icon-button--ghost');
      expect(b.querySelector('svg')).toHaveClass('ds-icon--16');
    });
  });

  it('has no actions without handlers (streaming, or no text)', () => {
    render(
      <ChatMessage author="assistant" name="Sam" {...copy} replyLabel="Reply">
        Still writing
      </ChatMessage>,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it.each([
    ['nothing', () => undefined, 'Copied'],
    ['false', () => false, 'Could not copy'],
    ['a throw', () => { throw new Error('denied'); }, 'Could not copy'],
    ['a resolved promise', () => Promise.resolve(), 'Copied'],
    ['a promise of false', () => Promise.resolve(false), 'Could not copy'],
    ['a rejection', () => Promise.reject(new Error('denied')), 'Could not copy'],
  ])('copy answering %s shows and announces %s', async (_, onCopy, expected) => {
    render(
      <ChatMessage author="you" name="You" onCopy={onCopy as () => boolean} {...copy}>
        Hello
      </ChatMessage>,
    );
    const before = icon(screen.getByRole('button'));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Copy message' })); });
    expect(screen.getByRole('status')).toHaveTextContent(expected);
    expect(icon(screen.getByRole('button', { name: expected }))).not.toBe(before);
  });

  it('keeps the result for motion.duration.undo, and a failure never shows the check', () => {
    vi.useFakeTimers();
    let ok = true;
    render(
      <ChatMessage author="assistant" name="Sam" onCopy={() => ok} {...copy}>
        Hello
      </ChatMessage>,
    );
    const button = screen.getByRole('button');
    fireEvent.click(button);
    const check = icon(button);
    act(() => void vi.advanceTimersByTime(3999));
    expect(button).toHaveAccessibleName('Copied');
    act(() => void vi.advanceTimersByTime(1));
    expect(button).toHaveAccessibleName('Copy message');
    ok = false;
    fireEvent.click(button);
    expect(button).toHaveAccessibleName('Could not copy');
    expect(icon(button)).not.toBe(check);
    act(() => void vi.advanceTimersByTime(4000));
    expect(button).toHaveAccessibleName('Copy message');
    vi.useRealTimers();
  });

  it('a disabled reply stays focusable, ignores presses and gives its reason', async () => {
    const onReply = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <ChatMessage author="assistant" name="Sam" onReply={onReply} replyLabel="Reply to Sam" replyDisabledReason="You can reply once the handover is done">
        Hello
      </ChatMessage>,
    );
    const button = screen.getByRole('button', { name: 'Reply to Sam' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).not.toBeDisabled();
    expect(button).toHaveAccessibleDescription('You can reply once the handover is done');
    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.click(button);
    expect(onReply).not.toHaveBeenCalled();
    await expectNoA11yViolations(container);
  });
});

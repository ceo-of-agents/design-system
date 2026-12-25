import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { Disclosure } from '../Disclosure/Disclosure';
import { defaultStreamPace, releasableMarkdown, BackfillBanner, ChapterMarker, ErrorPlate, InboxBanner, ReplyQuotes, StreamingCaret, StreamingText, streamStep, ThreadHead, TopicLine } from './ChatParts';

const q = (id: string, text: string) => ({ id, text, label: `Go to your message: ${text}`, onJump: () => {} });

describe('ReplyQuotes', () => {
  it('shows up to two quote buttons with the full text in the title', async () => {
    const onJump = vi.fn();
    const user = userEvent.setup();
    render(<ReplyQuotes quotes={[{ ...q('1', 'First'), onJump }, q('2', 'Second')]} foldLabel="" showLabel="" hideLabel="" />);
    const button = screen.getByRole('button', { name: 'Go to your message: First' });
    expect(button).toHaveAttribute('title', 'First');
    await user.click(button);
    expect(onJump).toHaveBeenCalled();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('folds three or more into one button that opens the list', async () => {
    const user = userEvent.setup();
    render(<ReplyQuotes quotes={[q('1', 'A'), q('2', 'B'), q('3', 'C')]} foldLabel="3 messages" showLabel="Show the 3 messages" hideLabel="Hide the 3 messages" />);
    const fold = screen.getByRole('button', { name: 'Show the 3 messages' });
    expect(fold).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Go to your message: A' })).toBeNull();
    await user.click(fold);
    expect(screen.getByRole('button', { name: 'Hide the 3 messages' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Go to your message: C' })).toBeInTheDocument();
  });
});

describe('streaming', () => {
  it('keeps the pace between the token bounds', () => {
    expect(defaultStreamPace).toEqual({ min: 40, max: 400, drainMs: 300 });
    // A small backlog goes at the minimum pace, a huge one at the maximum.
    expect(streamStep(0, 5, 1000)).toBe(5);
    expect(streamStep(0, 1000, 1000)).toBe(400);
    expect(streamStep(0, 6, 100)).toBeCloseTo(4);
    expect(streamStep(0, 30, 100)).toBeCloseTo(10);
    expect(streamStep(10, 10, 16)).toBe(10);
  });

  it('shows a finished text at once', () => {
    render(<StreamingText text="All of it" streaming={false} />);
    expect(screen.getByText('All of it')).toBeInTheDocument();
  });
});

describe('TopicLine', () => {
  const line = (extra: Partial<Parameters<typeof TopicLine>[0]> = {}) => (
    <TopicLine prefix="Topic in view: " period="16-18 Dec" title="Launch plan" jumpLabel="Go to the start of this topic: Launch plan" {...extra} />
  );

  it('reads "Topic in view: period / title" with the slash hidden, no role and no live region', () => {
    const { container } = render(line());
    expect(container.textContent).toContain('Topic in view: 16-18 Dec/Launch plan');
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent('/');
    expect(container.querySelector('[role],[aria-live]')).toBeNull();
  });

  it('draws the title as a button named "Go to the start of this topic: {title}"', () => {
    render(line());
    const button = screen.getByRole('button', { name: 'Go to the start of this topic: Launch plan' });
    expect(button).toHaveTextContent('Launch plan');
    expect(button).toHaveClass('ds-topic-line__title');
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('calls onJumpToTopicStart when the title is pressed, by pointer or keyboard', async () => {
    const onJump = vi.fn();
    const user = userEvent.setup();
    render(line({ onJumpToTopicStart: onJump }));
    await user.tab();
    expect(screen.getByRole('button')).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onJump).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button'));
    expect(onJump).toHaveBeenCalledTimes(2);
  });

  describe('when the topic changes', () => {
    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    });
    const reduced = (matches: boolean) => vi.stubGlobal('matchMedia', (query: string) => ({ matches, media: query, addEventListener() {}, removeEventListener() {} }));

    it('crossfades: the old text stays on its own hidden layer for the fast duration', () => {
      vi.useFakeTimers();
      reduced(false);
      const { container, rerender } = render(line());
      expect(container.querySelector('.ds-topic-line__text--leaving')).toBeNull();
      rerender(line({ period: '19 Dec', title: 'Beta pricing', jumpLabel: 'Go to the start of this topic: Beta pricing' }));
      const leaving = container.querySelector('.ds-topic-line__text--leaving');
      expect(leaving).toHaveAttribute('aria-hidden', 'true');
      expect(leaving).toHaveTextContent('16-18 Dec/Launch plan');
      expect(container.querySelector('.ds-topic-line__text.is-entering')).not.toBeNull();
      expect(screen.getByRole('button', { name: 'Go to the start of this topic: Beta pricing' })).toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(140);
      });
      expect(container.querySelector('.ds-topic-line__text--leaving')).toBeNull();
    });

    it('keeps the same button, so keyboard focus survives a topic change', () => {
      reduced(false);
      const { rerender } = render(line());
      const button = screen.getByRole('button');
      button.focus();
      rerender(line({ title: 'Beta pricing', jumpLabel: 'Go to the start of this topic: Beta pricing' }));
      expect(screen.getByRole('button')).toBe(button);
      expect(button).toHaveFocus();
    });

    it('changes at once under reduced motion: no second layer', () => {
      reduced(true);
      const { container, rerender } = render(line());
      rerender(line({ title: 'Beta pricing', jumpLabel: 'Go to the start of this topic: Beta pricing' }));
      expect(container.querySelector('.ds-topic-line__text--leaving')).toBeNull();
      expect(screen.getByRole('button')).toHaveTextContent('Beta pricing');
    });
  });

  it('is size.topicline high, draws an inset focus ring and no animation under reduced motion (stylesheet contract)', () => {
    const css = readFileSync(join(__dirname, 'ChatParts.css'), 'utf8');
    expect(css).toMatch(/\.ds-topic-line\s*\{[^}]*position:\s*sticky[^}]*height:\s*var\(--size-topicline\)/);
    expect(css).toMatch(/button\.ds-topic-line__title:focus-visible[^{]*\{[^}]*outline-offset:\s*var\(--focus-offset-inset\)/);
    expect(css).toMatch(/\.ds-topic-line__title\s*\{[^}]*height:\s*var\(--size-topicline\)/);
    expect(css).toMatch(/\.is-entering\s*\{[^}]*var\(--motion-duration-fast\) var\(--motion-easing-appear\)/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.ds-topic-line__text\.is-entering,\s*\.ds-topic-line__text--leaving\s*\{\s*animation:\s*none/);
  });
});

describe('ThreadHead', () => {
  it('explains why the button is disabled and shows the spinner line while handing over', () => {
    const { rerender } = render(<ThreadHead handOverLabel="Hand over to Maya" disabled disabledReason="Not yet" />);
    expect(screen.getByRole('button', { name: 'Hand over to Maya' })).toBeDisabled();
    rerender(<ThreadHead handOverLabel="Hand over to Maya" handingOverLabel="Handing over to Maya" />);
    expect(screen.getByRole('status')).toHaveTextContent('Handing over to Maya');
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('banners', () => {
  it('inbox banner is a status with one ghost button, or a quiet line when held', () => {
    const { rerender } = render(<InboxBanner text="1 handoff note waiting: Nora" actionLabel="Ask Maya to read them" actionDisabled />);
    expect(screen.getByRole('status')).toHaveTextContent('1 handoff note waiting: Nora');
    expect(screen.getByRole('button', { name: 'Ask Maya to read them' })).toBeDisabled();
    rerender(<InboxBanner held text="1 handoff note on hold" />);
    expect(screen.getByRole('status')).toHaveTextContent('1 handoff note on hold');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('backfill banner takes its tone from the state', () => {
    const { rerender } = render(<BackfillBanner state="failed" text="Failed" actionLabel="Try again" />);
    expect(screen.getByRole('status')).toHaveClass('ds-banner--danger');
    rerender(<BackfillBanner state="running" text="Running" />);
    expect(screen.getByRole('status')).toHaveClass('ds-banner--neutral');
  });

  it('error plate is a group named "Error" with at most one button', () => {
    render(<ErrorPlate groupLabel="Error" actionLabel="Try again">Claude Code stopped unexpectedly.</ErrorPlate>);
    expect(screen.getByRole('group', { name: 'Error' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Claude Code stopped unexpectedly.');
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('alert')).not.toHaveClass('ds-banner--details');
    expect(screen.getByRole('alert').querySelector('.ds-banner__details')).toBeNull();
  });

  it('error plate puts a detail on its own row, after the message and the button', async () => {
    const user = userEvent.setup();
    const detail: string | undefined = 'API Error: 400 prompt is too long';
    const { container } = render(
      <ErrorPlate groupLabel="Error" actionLabel="Try again">
        The context is full.
        {detail !== undefined && <Disclosure label="Show details">{detail}</Disclosure>}
      </ErrorPlate>,
    );
    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('ds-banner--details');
    expect(alert).toHaveTextContent('The context is full.');
    expect(alert.querySelector('.ds-banner__text')).toHaveTextContent(/^The context is full\.$/);
    const row = alert.querySelector('.ds-banner__details') as HTMLElement;
    expect(row).toContainElement(screen.getByText('Show details'));
    expect(row.previousElementSibling).toContainElement(screen.getByRole('button', { name: 'Try again' }));
    await user.click(screen.getByText('Show details'));
    expect(row.querySelector('details')).toHaveAttribute('open');
    await expectNoA11yViolations(container);
  });

  it('error plate drops the button under the message only when it has a detail and is narrow', () => {
    const plates = (
      <>
        <ErrorPlate groupLabel="With detail" actionLabel="Try again">
          Stopped.<Disclosure label="Show details">raw</Disclosure>
        </ErrorPlate>
        <ErrorPlate groupLabel="Plain" actionLabel="Try again">
          Stopped.
        </ErrorPlate>
      </>
    );
    const banner = (name: string) => screen.getByRole('group', { name }).firstElementChild as HTMLElement;
    // jsdom lays nothing out, so every banner measures 0 wide: narrower than `size.chat.min`.
    const { unmount } = render(plates);
    expect(banner('With detail')).toHaveAttribute('data-stacked', 'true');
    expect(banner('Plain')).not.toHaveAttribute('data-stacked');
    unmount();
    const width = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 760 } as DOMRect);
    render(plates);
    expect(banner('With detail')).not.toHaveAttribute('data-stacked');
    width.mockRestore();
  });

  it('error plate keeps the message in order and adds no detail row for a false detail', () => {
    const detail: string | undefined = undefined;
    const who = 'Claude Code';
    render(
      <ErrorPlate groupLabel="Error">
        {who} stopped. <strong>Nothing was lost.</strong>
        {detail !== undefined && <Disclosure label="Show details">{detail}</Disclosure>}
      </ErrorPlate>,
    );
    const alert = screen.getByRole('alert');
    expect(alert.querySelector('.ds-banner__text')).toHaveTextContent('Claude Code stopped. Nothing was lost.');
    expect(alert.querySelector('.ds-banner__details')).toBeNull();
  });
});

it('has no detectable accessibility violations', async () => {
  const { container } = render(
    <div>
      <ReplyQuotes quotes={[q('1', 'A')]} foldLabel="" showLabel="" hideLabel="" />
      <TopicLine prefix="Topic in view: " period="Last week" title="Launch plan" jumpLabel="Go to the start of this topic: Launch plan" />
      <ThreadHead handOverLabel="Hand over" />
      <InboxBanner text="1 note" actionLabel="Ask" />
      <ErrorPlate groupLabel="Error" actionLabel="Try again">Stopped.</ErrorPlate>
    </div>,
  );
  await expectNoA11yViolations(container);
});

describe('quotes without a jump, backfill states and chapter marker', () => {
  it('draws a quote without onJump as a static label with the full text in the title', () => {
    render(<ReplyQuotes quotes={[{ ...q('1', 'First'), onJump: undefined, fullText: 'First line and the rest' }]} foldLabel="" showLabel="" hideLabel="" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('group', { name: 'Go to your message: First' })).toHaveAttribute('title', 'First line and the rest');
  });

  it('disables the backfill action and marks it busy', () => {
    const { rerender } = render(<BackfillBanner state="offer" text="Not built" actionLabel="Build" actionDisabled />);
    expect(screen.getByRole('button', { name: 'Build' })).toBeDisabled();
    rerender(<BackfillBanner state="offer" text="Not built" actionLabel="Build" actionBusy />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: /Build/ })).toHaveAttribute('aria-busy', 'true');
  });

  it('names the chapter marker by period and title', async () => {
    const { container } = render(<ChapterMarker period="16 Dec" title="Price for the beta" flash />);
    expect(screen.getByRole('separator', { name: '16 Dec, Price for the beta' })).toHaveClass('is-flash');
    await expectNoA11yViolations(container);
  });
});

describe('TopicLine exit', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const line = (extra = {}) => <TopicLine prefix="Topic in view: " period="16 Dec" title="Launch plan" jumpLabel="Go" {...extra} />;

  it('fades out inert, folds, then unmounts', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(line());
    rerender(line({ open: false }));
    const el = container.querySelector('.ds-topic-line') as HTMLElement;
    expect(el).toHaveClass('is-leaving');
    expect(el).toHaveAttribute('inert');
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el).not.toHaveClass('is-folding');
    act(() => void vi.advanceTimersByTime(140));
    expect(el).toHaveClass('is-folding');
    act(() => void vi.advanceTimersByTime(260));
    expect(container.querySelector('.ds-topic-line')).toBeNull();
  });

  it('overlaid: no fold, gone after the fade', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(line({ overlaid: true }));
    rerender(line({ overlaid: true, open: false }));
    act(() => void vi.advanceTimersByTime(140));
    expect(container.querySelector('.ds-topic-line')).toBeNull();
  });

  it('coming back while it leaves cancels the exit', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(line());
    rerender(line({ open: false }));
    act(() => void vi.advanceTimersByTime(100));
    rerender(line({ open: true }));
    const el = container.querySelector('.ds-topic-line') as HTMLElement;
    expect(el).not.toHaveClass('is-leaving');
    expect(el).not.toHaveAttribute('inert');
    act(() => void vi.advanceTimersByTime(1000));
    expect(container.querySelector('.ds-topic-line')).toBeInTheDocument();
  });

  it('takes one frame under reduced motion, with no fold', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} })));
    const { container, rerender } = render(line());
    rerender(line({ open: false }));
    act(() => void vi.advanceTimersByTime(20));
    expect(container.querySelector('.ds-topic-line')).toBeNull();
  });
});

describe('releasableMarkdown', () => {
  it('shows closed text whole', () => {
    expect(releasableMarkdown('A **bold** and `code` and *em*.')).toBe('A **bold** and `code` and *em*.');
  });
  it('holds an unclosed marker run back until it closes', () => {
    expect(releasableMarkdown('A **bol')).toBe('A ');
    expect(releasableMarkdown('A *em')).toBe('A ');
    expect(releasableMarkdown('A `co')).toBe('A ');
    expect(releasableMarkdown('A _em')).toBe('A ');
    expect(releasableMarkdown('A **bold**')).toBe('A **bold**');
    expect(releasableMarkdown('A **bold*')).toBe('A ');
  });
  it('holds a link until its closing parenthesis', () => {
    expect(releasableMarkdown('See [the doc')).toBe('See ');
    expect(releasableMarkdown('See [the doc](https://exa')).toBe('See ');
    expect(releasableMarkdown('See [the doc](https://example.com)')).toBe('See [the doc](https://example.com)');
  });
  it('releases it at once when the line ends', () => {
    expect(releasableMarkdown('A **bol\nNext')).toBe('A **bol\nNext');
  });
  it('does not hold bullets, spaced stars or snake_case', () => {
    expect(releasableMarkdown('* item')).toBe('* item');
    expect(releasableMarkdown('2 * 3 = 6')).toBe('2 * 3 = 6');
    expect(releasableMarkdown('use snake_case here')).toBe('use snake_case here');
  });
  it('shows everything inside an open code fence', () => {
    expect(releasableMarkdown('```\nconst a = *b')).toBe('```\nconst a = *b');
  });
});

describe('StreamingText caret and Markdown', () => {
  const md = (text: string) => <p>{text}</p>;

  it('plain mode shows a caret as soon as it streams, before the first character, and removes it when the stream ends', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<StreamingText text="" />);
    const caret = container.querySelector('.ds-stream__caret');
    expect(caret).toBeInTheDocument();
    expect(caret).toHaveAttribute('aria-hidden', 'true');
    rerender(<StreamingText text="Done." streaming={false} />);
    expect(container.querySelector('.ds-stream__caret')).toHaveClass('is-leaving');
    expect(container.textContent).toBe('Done.');
    act(() => void vi.advanceTimersByTime(140));
    expect(container.querySelector('.ds-stream__caret')).toBeNull();
    vi.useRealTimers();
  });

  it('StreamingCaret is a hidden bar that an app can place itself', () => {
    const { container } = render(<p>Writing<StreamingCaret /></p>);
    const caret = container.querySelector('.ds-stream__caret');
    expect(caret).toHaveAttribute('aria-hidden', 'true');
    expect(caret).not.toHaveClass('is-leaving');
  });

  it('a finished reply has no caret', () => {
    const { container } = render(<StreamingText text="Old reply" streaming={false} />);
    expect(container.querySelector('.ds-stream__caret')).toBeNull();
  });

  it('under reduced motion the caret goes at once', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} })));
    const { container, rerender } = render(<StreamingText text="" />);
    rerender(<StreamingText text="Done." streaming={false} />);
    act(() => void vi.advanceTimersByTime(20));
    expect(container.querySelector('.ds-stream__caret')).toBeNull();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('renders through renderMarkdown in a MarkdownBody and puts the caret in the last block', () => {
    const { container } = render(<StreamingText text="Hello" streaming={false} renderMarkdown={md} />);
    expect(container.querySelector('.ds-markdown p')).toHaveTextContent('Hello');
    const { container: live } = render(<StreamingText text="" renderMarkdown={md} />);
    expect(live.querySelector('.ds-markdown')).toBeInTheDocument();
    expect(live.querySelector('.ds-stream__caret')).toBeInTheDocument();
  });

  it('the caret ends the last list item, and streamed pieces do not fade in Markdown mode', async () => {
    const render2 = (text: string) => (
      <>
        <p>intro</p>
        <ul>
          <li>one</li>
          <li>{text}</li>
        </ul>
      </>
    );
    const { container } = render(<StreamingText text="two" renderMarkdown={render2} />);
    await waitFor(() => expect(container.querySelector('li:last-child')).toHaveTextContent('two'));
    const caret = container.querySelector('.ds-stream__caret');
    expect(caret?.parentElement?.tagName).toBe('LI');
    expect(caret?.parentElement?.lastChild).toBe(caret);
    expect(container.querySelector('.ds-stream__piece')).toBeNull();
  });

  it('closes an open code fence for the renderer while it streams', async () => {
    const seen: string[] = [];
    render(
      <StreamingText
        text={'Run:\n```\nnpm te'}
        renderMarkdown={(t) => {
          seen.push(t);
          return <pre>{t}</pre>;
        }}
      />,
    );
    await waitFor(() => expect(seen.some((t) => t.includes('npm te'))).toBe(true));
    expect(seen.find((t) => t.includes('npm te'))!.endsWith('```')).toBe(true);
  });
});

describe('InboxBanner, the held line that opens', () => {
  const title = 'Set aside for later: Check the pricing page';

  it('without onOpen stays the plain text of before', () => {
    render(<InboxBanner held text={title} />);
    const status = screen.getByRole('status');
    expect(status.className).toBe('ds-inbox-held');
    expect(status.innerHTML).toBe(title);
  });

  it('is a button inside the status, named by its words, that opens a dialog', async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<InboxBanner held text={title} onOpen={onOpen} />);
    const button = screen.getByRole('button', { name: title });
    expect(screen.getByRole('status')).toContainElement(button);
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button.querySelector('svg')).toHaveClass('ds-icon--12', 'ds-inbox-held__chevron');
    expect(button.querySelectorAll('svg')).toHaveLength(1);
    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onOpen).toHaveBeenCalledTimes(2);
    await expectNoA11yViolations(container);
  });

  it('ignores onOpen on the banner that is not held', () => {
    render(<InboxBanner text="1 handoff note waiting: Lee" onOpen={() => {}} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('has a tooltip with the full text only while cut, and keeps the same button', async () => {
    let cut = false;
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(() => (cut ? 200 : 100));
    const client = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100);
    const { rerender } = render(<InboxBanner held text={title} onOpen={() => {}} />);
    const button = screen.getByRole('button');
    const tip = () => screen.getByRole('tooltip', { hidden: true });
    expect(tip()).toHaveTextContent('');
    cut = true;
    rerender(<InboxBanner held text={`${title}, and a much longer end`} onOpen={() => {}} />);
    await waitFor(() => expect(tip()).toHaveTextContent('and a much longer end'));
    expect(screen.getByRole('button')).toBe(button);
    scroll.mockRestore();
    client.mockRestore();
  });
});

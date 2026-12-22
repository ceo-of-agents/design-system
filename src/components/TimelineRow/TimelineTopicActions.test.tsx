import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Timeline, TimelinePeriod, TimelineTopic } from './TimelineRow';
import type { TimelineTopicActions } from './TimelineRow';
import { expectNoA11yViolations } from '../_internal/axe';

const spies = () => ({ open: vi.fn(), details: vi.fn() });
const actions = (title: string, onDetails: () => void): TimelineTopicActions => ({
  onDetails,
  detailsLabel: `Read the details: ${title}`,
  detailsTooltip: 'Read the details',
  goToChatLabel: `Go to chat: ${title}`,
  goToChatTooltip: 'Go to chat',
});

function Demo({ open, details, onHostKey }: ReturnType<typeof spies> & { onHostKey?: (prevented: boolean) => void }) {
  return (
    <div onKeyDown={(e) => onHostKey?.(e.defaultPrevented)}>
      <Timeline aria-label="Timeline">
        <TimelinePeriod title="This week" count={2}>
          <TimelineTopic title="Login fix" summary="Ada merged the fix." onClick={open} actions={actions('Login fix', details)} />
          <TimelineTopic title="Pricing page" summary="ACME layouts." here unavailableReason="Not in this chat" onClick={open} actions={actions('Pricing page', details)} />
        </TimelinePeriod>
        <TimelinePeriod title="Last week" count={1} defaultOpen={false}>
          <TimelineTopic title="Terms update" actions={actions('Terms update', details)} />
        </TimelinePeriod>
      </Timeline>
    </div>
  );
}

const main = (name: string) => screen.getByRole('button', { name });
const tabStops = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('button')].filter((b) => b.tabIndex === 0);

describe('TimelineTopic actions', () => {
  it('names the main area by the title and describes it with the summary; both buttons are siblings', () => {
    const { container } = render(<Demo {...spies()} />);
    const topic = main('Login fix');
    expect(topic).toHaveAccessibleDescription('Ada merged the fix.');
    const details = main('Read the details: Login fix');
    const chat = main('Go to chat: Login fix');
    expect(topic).not.toContainElement(details);
    expect(details.compareDocumentPosition(chat) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.querySelector('button button')).toBeNull();
  });

  it('main area and chat button both call onClick; details calls onDetails only', async () => {
    const user = userEvent.setup();
    const s = spies();
    render(<Demo {...s} />);
    await user.click(main('Login fix'));
    await user.click(main('Go to chat: Login fix'));
    expect(s.open).toHaveBeenCalledTimes(2);
    expect(s.details).not.toHaveBeenCalled();
    await user.click(main('Read the details: Login fix'));
    expect(s.details).toHaveBeenCalledTimes(1);
    expect(s.open).toHaveBeenCalledTimes(2);
  });

  it('unavailable: aria-disabled and focusable, announces the reason, calls nothing; details still works', async () => {
    const user = userEvent.setup();
    const s = spies();
    render(<Demo {...s} />);
    for (const name of ['Pricing page', 'Go to chat: Pricing page']) {
      const button = main(name);
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).not.toBeDisabled();
      expect(button).toHaveAccessibleDescription('Not in this chat');
    }
    const status = () => screen.getAllByRole('status').at(-1)!;
    expect(status()).toBeEmptyDOMElement();
    main('Pricing page').focus();
    await user.keyboard('{Enter}');
    expect(status().textContent).toBe('Not in this chat');
    await user.keyboard(' ');
    expect(status().textContent).toBe('Not in this chat\u00a0');
    await user.click(main('Go to chat: Pricing page'));
    expect(s.open).not.toHaveBeenCalled();
    await user.click(main('Read the details: Pricing page'));
    expect(s.details).toHaveBeenCalledTimes(1);
  });

  it('is one Tab stop, on the topic in view first, then on the topic last focused', async () => {
    const user = userEvent.setup();
    const { container } = render(<Demo {...spies()} />);
    expect(tabStops(container)).toEqual([main('Pricing page')]);
    await user.tab();
    expect(main('Pricing page')).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
    main('Login fix').focus();
    await user.keyboard('{ArrowRight}');
    expect(tabStops(container)).toEqual([main('Login fix')]);
  });

  it('keeps one Tab stop after a period opens', async () => {
    const user = userEvent.setup();
    const { container } = render(<Demo {...spies()} />);
    await user.click(screen.getByRole('button', { name: 'Last week' }));
    await waitFor(() => expect(tabStops(container)).toEqual([screen.getByRole('button', { name: 'Last week' })]));
  });

  it('Right goes to details then chat, Left comes back and then goes to the period', async () => {
    const user = userEvent.setup();
    render(<Demo {...spies()} />);
    main('Login fix').focus();
    for (const [key, name] of [
      ['{ArrowRight}', 'Read the details: Login fix'],
      ['{ArrowRight}', 'Go to chat: Login fix'],
      ['{ArrowRight}', 'Go to chat: Login fix'],
      ['{ArrowLeft}', 'Read the details: Login fix'],
      ['{ArrowLeft}', 'Login fix'],
      ['{ArrowLeft}', 'This week'],
    ] as const) {
      await user.keyboard(key);
      expect(screen.getByRole('button', { name })).toHaveFocus();
    }
  });

  it('Up and Down move between rows and land on the main area, also from a button', async () => {
    const user = userEvent.setup();
    render(<Demo {...spies()} />);
    main('Read the details: Login fix').focus();
    await user.keyboard('{ArrowDown}');
    expect(main('Pricing page')).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowUp}');
    expect(main('Login fix')).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(screen.getByRole('button', { name: 'Last week' })).toHaveFocus();
  });

  it('Right opens a closed period, Left closes it', async () => {
    const user = userEvent.setup();
    render(<Demo {...spies()} />);
    const period = screen.getByRole('button', { name: 'Last week' });
    period.focus();
    await user.keyboard('{ArrowRight}');
    expect(period).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{ArrowLeft}');
    expect(period).toHaveAttribute('aria-expanded', 'false');
  });

  it('marks the keys it used as handled, and leaves the ends of the list to the host', async () => {
    const user = userEvent.setup();
    const onHostKey = vi.fn();
    render(<Demo {...spies()} onHostKey={onHostKey} />);
    main('Login fix').focus();
    await user.keyboard('{ArrowDown}');
    expect(onHostKey).toHaveBeenLastCalledWith(true);
    screen.getByRole('button', { name: 'This week' }).focus();
    await user.keyboard('{ArrowUp}');
    expect(onHostKey).toHaveBeenLastCalledWith(false);
  });

  it('leaves a list without actions as it was: every row tabbable, arrows untouched', async () => {
    const user = userEvent.setup();
    const onKey = vi.fn((e: { defaultPrevented: boolean }) => e.defaultPrevented);
    const { container } = render(
      <div onKeyDown={onKey}>
        <Timeline>
          <TimelinePeriod title="This week" count={1}>
            <TimelineTopic title="Login fix" summary="Ada merged the fix." />
          </TimelinePeriod>
        </Timeline>
      </div>,
    );
    expect(container.querySelectorAll('[tabindex]')).toHaveLength(0);
    const topic = screen.getByRole('button', { name: /Login fix/ });
    expect(topic).not.toHaveAttribute('aria-labelledby');
    topic.focus();
    await user.keyboard('{ArrowLeft}');
    expect(onKey).toHaveReturnedWith(false);
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Demo {...spies()} />);
    await expectNoA11yViolations(container);
  });
});

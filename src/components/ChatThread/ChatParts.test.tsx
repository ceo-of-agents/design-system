import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { defaultStreamPace, BackfillBanner, ErrorPlate, InboxBanner, ReplyQuotes, StreamingText, streamStep, ThreadHead, TopicLine } from './ChatParts';

const q = (id: string, text: string) => ({ id, text, label: `Go to your message: ${text}` });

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
  it('reads "Topic in view: period / title" with the slash hidden', () => {
    const { container } = render(<TopicLine prefix="Topic in view: " period="Last week" title="Launch plan" />);
    expect(container.textContent).toContain('Topic in view: Last week/Launch plan');
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent('/');
    expect(container.querySelector('[role]')).toBeNull();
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
  });
});

it('has no detectable accessibility violations', async () => {
  const { container } = render(
    <div>
      <ReplyQuotes quotes={[q('1', 'A')]} foldLabel="" showLabel="" hideLabel="" />
      <TopicLine prefix="Topic in view: " period="Last week" title="Launch plan" />
      <ThreadHead handOverLabel="Hand over" />
      <InboxBanner text="1 note" actionLabel="Ask" />
      <ErrorPlate groupLabel="Error" actionLabel="Try again">Stopped.</ErrorPlate>
    </div>,
  );
  await expectNoA11yViolations(container);
});

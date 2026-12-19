import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Timeline, TimelinePeriod, TimelineTopic } from './TimelineRow';
import { expectNoA11yViolations } from '../_internal/axe';

function Demo({ status = '', highlight, onOpen }: { status?: string; highlight?: string; onOpen?: () => void }) {
  return (
    <Timeline status={status} aria-label="Timeline">
      <TimelinePeriod title="This week" count={2}>
        <TimelineTopic title="Login fix" summary="Nora (Engineering) merged the fix for the sign-in loop." asOf="As of 3 Dec" here onClick={onOpen} highlight={highlight} />
        <TimelineTopic title="Pricing page" summary="Ivo (Design) shared two layouts." highlight={highlight} />
      </TimelinePeriod>
      <TimelinePeriod title="Last week" count={1} defaultOpen={false}>
        <TimelineTopic title="Terms update" summary="Lena (Legal) reviewed the draft." />
      </TimelinePeriod>
    </Timeline>
  );
}

describe('TimelineRow', () => {
  it('a period row is a toggle button with aria-expanded; topics are buttons in a list', () => {
    render(<Demo />);
    const period = screen.getByRole('button', { name: 'This week' });
    expect(period).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Last week' })).toHaveAttribute('aria-expanded', 'false');
    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).getAllByRole('button')).toHaveLength(2);
  });

  it('the period row is a compact Panel section header with a plain count', () => {
    const { container } = render(<Demo />);
    expect(container.querySelector('.ds-section-head')).toHaveClass('ds-section-head--compact');
    expect(container.querySelector('.ds-section-head__count')).toHaveTextContent('2');
    expect(container.querySelector('.ds-badge')).toBeNull();
  });

  it('a nested period (a week under its month) is indented; others are not', () => {
    const { container } = render(
      <Timeline>
        <TimelinePeriod title="December" count={1}>
          <TimelineTopic title="Roadmap" />
        </TimelinePeriod>
        <TimelinePeriod nested title="This week" count={1}>
          <TimelineTopic title="Launch" />
        </TimelinePeriod>
      </Timeline>,
    );
    const sections = container.querySelectorAll('.ds-timeline-period');
    expect(sections[0]).not.toHaveClass('ds-timeline-period--nested');
    expect(sections[1]).toHaveClass('ds-timeline-period--nested');
  });

  it('expanding a collapsed period shows its topics', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    expect(screen.queryByRole('button', { name: /Terms update/ })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Last week' }));
    expect(screen.getByRole('button', { name: /Terms update/ })).toBeInTheDocument();
  });

  it('here: aria-current=location and the here class on the topic in view only', () => {
    render(<Demo />);
    const here = screen.getByRole('button', { name: /Login fix/ });
    expect(here).toHaveAttribute('aria-current', 'location');
    expect(here).toHaveClass('is-here');
    expect(screen.getByRole('button', { name: /Pricing page/ })).not.toHaveAttribute('aria-current');
  });

  it('a topic shows title, summary and the stale note, and click moves the thread', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<Demo onOpen={onOpen} />);
    const topic = screen.getByRole('button', { name: /Login fix/ });
    expect(topic).toHaveTextContent('Nora (Engineering) merged the fix for the sign-in loop.');
    expect(topic).toHaveTextContent('As of 3 Dec');
    await user.click(topic);
    expect(onOpen).toHaveBeenCalledTimes(1);
    topic.focus();
    await user.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it('found: the matched text is marked, case-insensitively, in title and summary', () => {
    const { container } = render(<Demo highlight="fix" />);
    const marks = [...container.querySelectorAll('mark.ds-timeline-topic__match')].map((m) => m.textContent);
    expect(marks).toEqual(['fix', 'fix']);
    expect(screen.getByRole('button', { name: /Login fix/ })).toHaveClass('is-found');
    expect(screen.getByRole('button', { name: /Pricing page/ })).not.toHaveClass('is-found');
    expect(screen.getByRole('button', { name: /Login fix/ })).toHaveTextContent('Login fix');
  });

  it('announces the count of topics found in a polite status', () => {
    const { rerender } = render(<Demo />);
    const region = screen.getByRole('status');
    expect(region).toBeEmptyDOMElement();
    rerender(<Demo status="2 topics found" highlight="the" />);
    expect(screen.getByRole('status')).toBe(region);
    expect(region).toHaveTextContent('2 topics found');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Demo status="1 topic found" highlight="fix" />);
    await expectNoA11yViolations(container);
  });
});

describe('Timeline gaps', () => {
  it('shows the date range and the flash class on a topic', () => {
    render(
      <TimelinePeriod title="December" count={1}>
        <TimelineTopic title="Login fix" dateRange="14 to 20 Dec" flash />
      </TimelinePeriod>,
    );
    expect(screen.getByText('14 to 20 Dec')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Login fix/ })).toHaveClass('is-flash');
  });

  it('shows the closed summary only while the period is closed', async () => {
    const user = userEvent.setup();
    render(
      <TimelinePeriod title="November" count={1} defaultOpen={false} closedSummary="Release notes">
        <TimelineTopic title="Notes" />
      </TimelinePeriod>,
    );
    expect(screen.getByText('Release notes')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /November/ }));
    expect(screen.queryByText('Release notes')).toBeNull();
  });
});

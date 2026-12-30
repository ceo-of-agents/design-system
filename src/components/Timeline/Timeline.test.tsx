import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { TimelinePeriod, TimelineTopic } from '../TimelineRow/TimelineRow';
import userEvent from '@testing-library/user-event';
import { BackfillDialog, ChapterCard, TimelineHit, TimelinePanel, TimelineRail } from './Timeline';
import { readSrc, rule } from '../../../test/css-helpers';
import { expectNoA11yViolations } from '../_internal/axe';

const periods = [
  { id: 'w', label: ['14', 'Dec'] as [string, string], ariaLabel: '14 Dec, 3 topics. Open the timeline on this period', current: true },
  { id: 'm', label: ['Nov'] as [string], ariaLabel: 'Nov, 5 topics. Open the timeline on this period' },
];

const rail = (extra = {}) => (
  <TimelineRail label="Chat timeline" periods={periods} openLabel="Open timeline (Cmd+J)" closeLabel="Close timeline (Cmd+J)" expandShortcut="Meta+J" panelId="tl" {...extra} />
);

describe('TimelineRail', () => {
  it('is a labelled aside with a current period and a toggle', () => {
    render(rail());
    expect(screen.getByRole('complementary', { name: 'Chat timeline' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^14 Dec/ })).toHaveAttribute('aria-current', 'true');
    const expand = screen.getByRole('button', { name: 'Open timeline (Cmd+J)' });
    expect(expand).toHaveAttribute('aria-expanded', 'false');
    expect(expand).toHaveAttribute('aria-controls', 'tl');
    expect(expand).toHaveAttribute('aria-keyshortcuts', 'Meta+J');
  });

  it('moves between period buttons with Down and opens a period', async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    render(rail({ onOpen }));
    screen.getByRole('button', { name: /^14 Dec/ }).focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: /^Nov/ })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledWith('m');
  });
});

describe('TimelineRail keyboard', () => {
  const three = [
    { id: 'a', label: ['A'] as [string], ariaLabel: 'A period' },
    { id: 'b', label: ['B'] as [string], ariaLabel: 'B period', current: true },
    { id: 'c', label: ['C'] as [string], ariaLabel: 'C period' },
  ];
  const railOf = (extra = {}) => <TimelineRail label="Chat timeline" periods={three} openLabel="Open" closeLabel="Close" panelId="tl" {...extra} />;

  it('is two Tab stops: the toggle, then the current period', async () => {
    const user = userEvent.setup();
    render(railOf());
    expect(screen.getByRole('button', { name: 'A period' })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('button', { name: 'B period' })).toHaveAttribute('tabindex', '0');
    await user.tab();
    expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'B period' })).toHaveFocus();
  });

  it('lands on the last period when none is current', () => {
    render(railOf({ periods: three.map((p) => ({ ...p, current: false })) }));
    expect(screen.getByRole('button', { name: 'C period' })).toHaveAttribute('tabindex', '0');
  });

  it('moves with Up and Down without wrapping, and with Home and End', async () => {
    const user = userEvent.setup();
    render(railOf());
    screen.getByRole('button', { name: 'B period' }).focus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(screen.getByRole('button', { name: 'C period' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'C period' })).toHaveAttribute('tabindex', '0');
    await user.keyboard('{Home}');
    expect(screen.getByRole('button', { name: 'A period' })).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('button', { name: 'A period' })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('button', { name: 'C period' })).toHaveFocus();
  });

  it('opens on Space and returns focus to the period that opened it when the panel closes', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const { rerender } = render(railOf({ onOpen }));
    screen.getByRole('button', { name: 'C period' }).focus();
    await user.keyboard(' ');
    expect(onOpen).toHaveBeenCalledWith('c');
    rerender(railOf({ onOpen, open: true }));
    (document.activeElement as HTMLElement | null)?.blur();
    rerender(railOf({ onOpen, open: false }));
    expect(screen.getByRole('button', { name: 'C period' })).toHaveFocus();
  });

  it('returns focus to the toggle when that opened the panel', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const { rerender } = render(railOf({ onToggle }));
    await user.click(screen.getByRole('button', { name: 'Open' }));
    rerender(railOf({ onToggle, open: true }));
    (document.activeElement as HTMLElement | null)?.blur();
    rerender(railOf({ onToggle, open: false }));
    expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
  });

  it('opens the period tooltip on keyboard focus', async () => {
    const user = userEvent.setup();
    render(railOf({ periods: three.map((p) => ({ ...p, tooltip: `Tip ${p.id}` })) }));
    await user.tab();
    await user.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Tip b');
  });

  it('moves focus into the panel row of the period that opened it (initialFocusId)', () => {
    render(
      <TimelinePanel label="Timeline" title="Timeline" searchLabel="Search" query="" clearLabel="Clear" initialFocusId="row-b">
        <TimelinePeriod id="row-a" title="A" count={1}><TimelineTopic title="t" summary="s" /></TimelinePeriod>
        <TimelinePeriod id="row-b" title="B" count={1}><TimelineTopic title="t" summary="s" /></TimelinePeriod>
      </TimelinePanel>,
    );
    expect(document.getElementById('row-b')?.contains(document.activeElement)).toBe(true);
  });

  it('flips the toggle: chevron, label and aria-expanded, and calls onToggle in both states', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const { rerender, container } = render(railOf({ onToggle }));
    const closed = screen.getByRole('button', { name: 'Open' });
    expect(closed).toHaveAttribute('aria-expanded', 'false');
    const closedIcon = container.querySelector('.ds-tl-rail__toggle svg')?.innerHTML;
    await user.click(closed);
    expect(onToggle).toHaveBeenCalledTimes(1);
    rerender(railOf({ onToggle, open: true }));
    const opened = screen.getByRole('button', { name: 'Close' });
    expect(opened).toHaveAttribute('aria-expanded', 'true');
    expect(container.querySelector('.ds-tl-rail__toggle svg')?.innerHTML).not.toBe(closedIcon);
    await user.click(opened);
    expect(onToggle).toHaveBeenCalledTimes(2);
  });

  it('keeps the toggle and the date buttons live while open', () => {
    const { container } = render(railOf({ open: true }));
    expect(container.querySelector('.ds-tl-rail')).not.toHaveAttribute('inert');
    expect(container.querySelector('.ds-tl-rail__list')).not.toHaveAttribute('inert');
    expect(container.querySelector('.ds-tl-rail__list')?.closest('[inert]')).toBeNull();
  });

  it('does nothing on a click of the empty rail, open or closed', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const onSelectPeriod = vi.fn();
    const onToggle = vi.fn();
    const { container, rerender } = render(railOf({ onOpen, onSelectPeriod, onToggle }));
    await user.click(container.querySelector('aside') as HTMLElement);
    await user.click(container.querySelector('ul') as HTMLElement);
    rerender(railOf({ onOpen, onSelectPeriod, onToggle, open: true }));
    await user.click(container.querySelector('aside') as HTMLElement);
    expect(onOpen).not.toHaveBeenCalled();
    expect(onSelectPeriod).not.toHaveBeenCalled();
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('calls onSelectPeriod for a date button when closed and when open; onOpen only when closed', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const onSelectPeriod = vi.fn();
    const { rerender } = render(railOf({ onOpen, onSelectPeriod }));
    await user.click(screen.getByRole('button', { name: 'B period' }));
    expect(onSelectPeriod).toHaveBeenLastCalledWith('b');
    expect(onOpen).toHaveBeenCalledWith('b');
    rerender(railOf({ onOpen, onSelectPeriod, open: true }));
    await user.click(screen.getByRole('button', { name: 'C period' }));
    expect(onSelectPeriod).toHaveBeenLastCalledWith('c');
    expect(onSelectPeriod).toHaveBeenCalledTimes(2);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('draws the date pill from its label, not from the rail width', () => {
    const css = readFileSync(resolve(__dirname, 'Timeline.css'), 'utf8');
    const block = css.match(/\.ds-tl-rail__period \{[^}]*\}/)?.[0] ?? '';
    expect(block).toContain('width: fit-content');
    expect(block).toContain('padding-inline: var(--space-8)');
    expect(css).toMatch(/\.ds-tl-rail__list > li > \.ds-tooltip-anchor \{[^}]*justify-content: center/);
  });
});

describe('TimelinePanel', () => {
  const panel = (extra = {}) => (
    <TimelinePanel
      label="Timeline"
      title="Timeline"
      shortcut="Cmd+J"
      searchLabel="Search the whole chat"
      query=""
      clearLabel="Clear search"
      {...extra}
    >
      <TimelineHit title="Budget plan" where="Chat, 12 Dec" onClick={() => {}} />
    </TimelinePanel>
  );

  it('draws no scrim without overlay', () => {
    const { container } = render(panel());
    expect(container.querySelector('.ds-tl-scrim')).toBeNull();
  });

  it('overlay draws a scrim behind the panel; a click on it calls onClose', async () => {
    const onClose = vi.fn();
    const { container } = render(panel({ overlay: true, onClose }));
    const scrim = container.querySelector('.ds-tl-scrim') as HTMLElement;
    expect(scrim).not.toBeNull();
    expect(scrim).toHaveAttribute('aria-hidden', 'true');
    expect(scrim.nextElementSibling).toBe(screen.getByRole('region', { name: 'Timeline' }));
    await userEvent.click(scrim);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('is a named region with a heading and a search', () => {
    render(panel());
    expect(screen.getByRole('region', { name: 'Timeline' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Timeline' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search the whole chat' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
  });

  it('clears the search and closes on Escape', async () => {
    const onQueryChange = vi.fn();
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(panel({ query: 'budget', onQueryChange, onClose, searchStatus: '1 topic found' }));
    expect(screen.getByRole('status')).toHaveTextContent('1 topic found');
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(onQueryChange).toHaveBeenCalledWith('');
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('draws filters between the search and the status line, outside the body, and nothing without them', () => {
    const { container, rerender } = render(panel());
    expect(container.querySelector('.ds-tl-panel__filters')).toBeNull();
    rerender(panel({ filters: <button type="button">Hiring</button> }));
    const slot = container.querySelector('.ds-tl-panel__filters')!;
    expect(slot).toContainElement(screen.getByRole('button', { name: 'Hiring' }));
    expect(slot.previousElementSibling).toHaveClass('ds-tl-panel__search');
    expect(slot.nextElementSibling).toHaveClass('ds-tl-panel__status');
    expect(slot.closest('.ds-tl-panel__body')).toBeNull();
    const filters = rule(readSrc('components/Timeline/Timeline.css'), '.ds-tl-panel__filters');
    expect(filters).toContain('padding: var(--space-8) var(--space-12);');
  });

  it('offers the status action after the text, outside the same live region', async () => {
    const onAction = vi.fn();
    const action = { label: 'Show all', onAction };
    const user = userEvent.setup();
    const { rerender } = render(panel({ searchStatusAction: action }));
    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();
    expect(screen.queryByRole('button', { name: 'Show all' })).not.toBeInTheDocument();
    rerender(panel({ searchStatus: '3 of 12 topics.', searchStatusAction: action }));
    const link = screen.getByRole('button', { name: 'Show all' });
    expect(screen.getByRole('status')).toBe(status);
    expect(status).toHaveTextContent(/^3 of 12 topics\.$/);
    expect(status).not.toContainElement(link);
    expect(link).toHaveClass('ds-filter-status__action');
    expect(status.parentElement).toHaveTextContent('3 of 12 topics. Show all');
    await user.click(link);
    expect(onAction).toHaveBeenCalledTimes(1);
    rerender(panel({ searchStatus: '3 of 12 topics.' }));
    expect(screen.queryByRole('button', { name: 'Show all' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBe(status);
    rerender(panel({ searchStatus: '', searchStatusAction: action }));
    expect(screen.queryByRole('button', { name: 'Show all' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBe(status);
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<div>{rail()}{panel({ query: 'x' })}</div>);
    await expectNoA11yViolations(container);
  });
});

describe('ChapterCard', () => {
  it('is a dialog named by the chapter with summary, sections and actions', async () => {
    const onResume = vi.fn();
    render(
      <ChapterCard
        open
        onClose={() => {}}
        title="Launch checklist"
        closeLabel="Close"
        meta={['Opened 3 Dec', 'Updated 14 Dec']}
        summary="Planning the launch steps."
        standsHeading="Where it stands"
        stands="Copy is ready."
        openHeading="Still open"
        stillOpen={['Pick a date']}
        showLabel="Show in chat"
        resumeLabel="Resume"
        onResume={onResume}
      />,
    );
    expect(screen.getByRole('dialog', { name: 'Launch checklist' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Still open' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Resume' }));
    expect(onResume).toHaveBeenCalled();
  });
});

describe('BackfillDialog', () => {
  const dialog = (extra = {}) => (
    <BackfillDialog
      open
      inline
      onClose={() => undefined}
      title="Find chapters in your earlier chat"
      closeLabel="Close"
      rangeLabel="What to read"
      ranges={[{ value: '30', label: 'Last 30 days' }, { value: 'all', label: 'The whole chat' }]}
      range="30"
      estimate="About 240 messages in 3 calls."
      rangeText="From 14 Nov to 14 Dec."
      dontAskLabel="Don't ask again"
      notNowLabel="Not now"
      startLabel="Start"
      {...extra}
    />
  );

  it('has a named radio group, a polite estimate and one primary', () => {
    render(dialog());
    expect(screen.getByRole('radiogroup', { name: 'What to read' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Last 30 days' })).toBeChecked();
    expect(screen.getByRole('status')).toHaveTextContent('About 240 messages in 3 calls.');
    expect(screen.getByRole('status')).toHaveTextContent('From 14 Nov to 14 Dec.');
  });

  it('disables Start until the estimate has messages and shows a problem as an alert', () => {
    render(dialog({ startDisabled: true, problem: 'The estimate could not be worked out.' }));
    expect(screen.getByRole('button', { name: 'Start' })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('The estimate could not be worked out.');
  });

  it('leaves out Don\'t ask again in a pass', () => {
    render(dialog({ dontAskLabel: undefined }));
    expect(screen.queryByRole('button', { name: "Don't ask again" })).toBeNull();
  });
});

describe('TimelineRail date labels', () => {
  const css = readSrc('components/Timeline/Timeline.css');
  it('draws each date on one line, the parts joined with a space', () => {
    const { container } = render(rail());
    const lines = container.querySelectorAll('.ds-tl-rail__line');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toHaveTextContent('14 Dec');
    expect(lines[1]).toHaveTextContent('Nov');
  });
  it('the label line never wraps or truncates', () => {
    const line = rule(css, '.ds-tl-rail__line');
    expect(line).toContain('white-space: nowrap');
    expect(line).not.toMatch(/overflow|text-overflow|max-width/);
  });
  it('dates, pill and toggle share the rail axis: symmetric box, no insets, centred text', () => {
    expect(rule(css, '.ds-tl-rail__list')).toContain('padding: 0;');
    expect(rule(css, '.ds-tl-rail__list > li')).toContain('justify-content: center');
    const period = rule(css, '.ds-tl-rail__period');
    expect(period).toContain('padding-inline: var(--space-8);');
    expect(period).toContain('text-align: center');
    expect(rule(css, '.ds-tl-rail')).toContain('align-items: center');
  });
});

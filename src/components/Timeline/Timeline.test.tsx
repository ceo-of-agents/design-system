import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChapterCard, TimelineHit, TimelinePanel, TimelineRail } from './Timeline';
import { expectNoA11yViolations } from '../_internal/axe';

const periods = [
  { id: 'w', label: ['14', 'Dec'] as [string, string], ariaLabel: '14 Dec, 3 topics. Open the timeline on this period', current: true },
  { id: 'm', label: ['Nov'] as [string], ariaLabel: 'Nov, 5 topics. Open the timeline on this period' },
];

const rail = (extra = {}) => (
  <TimelineRail label="Chat timeline" periods={periods} expandLabel="Open the timeline (Cmd+J)" expandShortcut="Meta+J" panelId="tl" {...extra} />
);

describe('TimelineRail', () => {
  it('is a labelled aside with a current period and an expand button', () => {
    render(rail());
    expect(screen.getByRole('complementary', { name: 'Chat timeline' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^14 Dec/ })).toHaveAttribute('aria-current', 'true');
    const expand = screen.getByRole('button', { name: 'Open the timeline (Cmd+J)' });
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

describe('TimelinePanel', () => {
  const panel = (extra = {}) => (
    <TimelinePanel
      label="Timeline"
      title="Timeline"
      closeLabel="Close timeline"
      shortcut="Cmd+J"
      searchLabel="Search the whole chat"
      query=""
      clearLabel="Clear search"
      {...extra}
    >
      <TimelineHit title="Budget plan" where="Chat, 12 Dec" onClick={() => {}} />
    </TimelinePanel>
  );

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

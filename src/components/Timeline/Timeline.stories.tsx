import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { sampleStreams, sampleWords } from '../StreamFilter/sample';
import { StreamFilter } from '../StreamFilter/StreamFilter';
import { Timeline as TimelineList, TimelinePeriod, TimelineTopic } from '../TimelineRow/TimelineRow';
import { BackfillDialog, ChapterCard, TimelineHit, TimelinePanel, TimelineRail } from './Timeline';

const meta: Meta<typeof TimelinePanel> = {
  title: 'Organisms/Timeline',
  tags: ['autodocs'],
  component: TimelinePanel,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The chat timeline: a 72 px rail of period buttons, each date on one line (plain text, the current period on a selected fill), the 360 px panel (head, search, periods and topics, passes) and the chapter card dialog. Periods and topics reuse the Timeline row molecules.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof TimelinePanel>;

const periods = [
  { id: 'w', label: ['14', 'Dec'] as [string, string], ariaLabel: '14 Dec, 3 topics. Open the timeline on this period', current: true },
  { id: 'w2', label: ['7', 'Dec'] as [string, string], ariaLabel: '7 Dec, 2 topics. Open the timeline on this period' },
  { id: 'n', label: ['Nov'] as [string], ariaLabel: 'Nov, 5 topics. Open the timeline on this period' },
  { id: 'q', label: ['Q3', '2026'] as [string, string], ariaLabel: 'Q3 2026, 9 topics. Open the timeline on this period' },
  { id: 'o', label: ['up to', '2025'] as [string, string], ariaLabel: 'Up to 2025, 4 topics. Open the timeline on this period' },
];

function Tree() {
  return (
    <TimelineList>
      <TimelinePeriod title="This week" meta="14 to 20 Dec, 3 topics" defaultOpen>
        <TimelineTopic title="Launch checklist" summary="Planning the launch steps and who owns each." here />
        <TimelineTopic title="Budget plan" summary="Compared two options for the quarter." asOf="As of 3 Dec" />
        <TimelineTopic title="Team offsite" summary="Picked a date and a venue." />
      </TimelinePeriod>
      <TimelinePeriod title="Last week" meta="7 to 13 Dec, 2 topics" defaultOpen={false}>
        <TimelineTopic title="Hiring" summary="Wrote the job post." />
        <TimelineTopic title="Roadmap" summary="Reordered the next three items." />
      </TimelinePeriod>
    </TimelineList>
  );
}

/** A month with its weeks nested under it: `nested` indents the week rows one step. */
export const MonthWithWeeks: Story = {
  name: 'Month with weeks',
  parameters: { layout: 'padded' },
  render: () => (
    <div style={{ width: '22rem' }}>
      <TimelineList>
        <TimelinePeriod title="December" meta="9 topics" defaultOpen>
          <TimelineTopic title="Year plan" summary="Drafted the goals for next year." />
        </TimelinePeriod>
        <TimelinePeriod nested title="This week" meta="14 to 20 Dec, 3 topics" defaultOpen>
          <TimelineTopic title="Launch checklist" summary="Planning the launch steps." here />
        </TimelinePeriod>
        <TimelinePeriod nested title="Last week" meta="7 to 13 Dec, 2 topics" defaultOpen={false}>
          <TimelineTopic title="Hiring" summary="Wrote the job post." />
        </TimelinePeriod>
      </TimelineList>
    </div>
  ),
};

function Frame({ open: initial = false, query: q = '' }: { open?: boolean; query?: string }) {
  const [open, setOpen] = useState(initial);
  const [query, setQuery] = useState(q);
  return (
    <div style={{ display: 'flex', height: '100vh', position: 'relative' }}>
      <TimelineRail
        label="Chat timeline"
        periods={periods}
        openLabel="Open timeline (Cmd+J)"
        closeLabel="Close timeline (Cmd+J)"
        expandShortcut="Meta+J"
        panelId="tl-panel"
        open={open}
        onSelectPeriod={() => setOpen(true)}
        onToggle={() => setOpen((v) => !v)}
      />
      {open ? (
        <TimelinePanel
          id="tl-panel"
          label="Timeline"
          title="Timeline"
          shortcut="Cmd+J"
          searchLabel="Search the whole chat"
          query={query}
          onQueryChange={setQuery}
          clearLabel="Clear search"
          searchStatus={query ? '1 topic found' : ''}
          onClose={() => setOpen(false)}
          passes={query ? undefined : [{ id: 'redo', label: 'Redo topics with the new rules' }, { id: 'lines', label: 'Write missing lines' }]}
        >
          {query ? (
            <TimelineHit
              title={<><mark>Budget</mark> plan</>}
              where="Chat, 12 Dec"
              snippet={<><strong>You:</strong> Let us compare the two <mark>budget</mark> options before Friday.</>}
            />
          ) : (
            <Tree />
          )}
        </TimelinePanel>
      ) : null}
    </div>
  );
}

/** Closed: one toggle at the top (chevron-right), then the periods. */
export const RailOnly: Story = { name: 'Rail closed', render: () => <Frame /> };
/** Open and docked beside the chat: the same toggle, now chevron-left, in the same place. */
export const PanelOpen: Story = { name: 'Open, docked', render: () => <Frame open /> };
export const SearchHits: Story = { name: 'Search hits', render: () => <Frame open query="budget" /> };

export const Chapter: Story = {
  name: 'Chapter card',
  render: () => (
    <ChapterCard
      open
      inline
      onClose={() => {}}
      title="Launch checklist"
      closeLabel="Close"
      meta={['Opened 3 Dec', 'Updated 14 Dec']}
      summary="Planning the launch steps and who owns each one."
      standsHeading="Where it stands"
      stands="The copy is ready and the owners are named."
      openHeading="Still open"
      stillOpen={['Pick a launch date', 'Confirm the support rota']}
      showLabel="Show in chat"
      resumeLabel="Resume"
    />
  ),
};

export const ChapterProblems: Story = {
  name: 'Chapter card, empty and with problems',
  render: () => (
    <ChapterCard
      open
      inline
      onClose={() => {}}
      title="Untitled chapter"
      closeLabel="Close"
      meta={['Opened 3 Dec']}
      summary="No summary is saved for this chapter yet."
      problemsLabel="This card has problems:"
      problems={['The card has no title.']}
      resumeLabel="Resume"
    />
  ),
};

/** The 960 px window: the centre column cannot stay at the chat minimum, so the open panel overlays the chat from its left edge (`z.view`, `shadow.sm`, hairline) over a scrim (`color.bg.scrim`). The rail stays docked. */
export const OverlayAt960: Story = {
  name: 'Open, overlay at 960',
  parameters: { viewport: { defaultViewport: 'responsive' } },
  render: () => (
    <div style={{ display: 'flex', width: '60rem', height: '100vh', minHeight: '32rem' }}>
      <TimelineRail label="Chat timeline" periods={periods} openLabel="Open timeline (Cmd+J)"
        closeLabel="Close timeline (Cmd+J)" expandShortcut="Meta+J" panelId="tl-ov" open onToggle={() => undefined} />
      {/* The centre column: the panel overlays it from its left edge, over its full height. */}
      <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
        <div style={{ padding: '1rem' }} aria-hidden="true">
          The chat is dimmed under the panel by a scrim; a click on the scrim closes the panel.
        </div>
        <TimelinePanel
          id="tl-ov"
          overlay
          onClose={() => undefined}
          label="Timeline"
          title="Timeline"
          shortcut="Cmd+J"
          searchLabel="Search the whole chat"
          query=""
          clearLabel="Clear search"
          passes={[{ id: 'redo', label: 'Redo topics with the new rules' }, { id: 'lines', label: 'Write missing lines' }]}
        >
          <Tree />
        </TimelinePanel>
      </div>
    </div>
  ),
};

const backfill = {
  open: true,
  inline: true,
  onClose: () => undefined,
  closeLabel: 'Close',
  rangeLabel: 'What to read',
  ranges: [{ value: '30', label: 'Last 30 days' }, { value: 'all', label: 'The whole chat' }],
  notNowLabel: 'Not now',
  startLabel: 'Start',
};
const offer = 'Your earlier messages are not split into chapters yet. Your chief of staff can read them and group them by topic.';

export const BackfillFind: Story = {
  name: 'Backfill dialog',
  render: () => (
    <BackfillDialog
      {...backfill}
      title="Find chapters in your earlier chat"
      offer={offer}
      range="30"
      estimate="About 240 messages in 3 calls with the chat model: roughly 52,000 tokens read and 3,000 tokens written. This uses your plan; the app cannot tell what it costs."
      rangeText="From 14 Nov to 14 Dec."
      dontAskLabel="Don't ask again"
    />
  ),
};
export const BackfillEstimating: Story = {
  name: 'Backfill dialog, estimating',
  render: () => <BackfillDialog {...backfill} title="Find chapters in your earlier chat" offer={offer} range="all" estimating estimate="Estimating" dontAskLabel="Don't ask again" startDisabled />,
};
export const BackfillNothing: Story = {
  name: 'Backfill dialog, nothing to read',
  render: () => <BackfillDialog {...backfill} title="Find chapters in your earlier chat" offer={offer} range="30" estimate="There is nothing to read in this range." dontAskLabel="Don't ask again" startDisabled />,
};
export const BackfillPass: Story = {
  name: 'Backfill dialog, lines pass',
  render: () => (
    <BackfillDialog
      {...backfill}
      title="Write missing lines"
      ranges={[{ value: '30', label: 'Last 30 days' }]}
      range="30"
      estimate="About 40 messages in 1 call with the chat model: roughly 9,000 tokens read and 800 tokens written. This uses your plan; the app cannot tell what it costs."
      problem="The estimate could not be worked out. Try again."
    />
  ),
};

/** Keyboard on the closed rail: Tab lands on the current period (one stop for the list), Up and Down move without wrapping, Home and End jump, Enter opens the panel on that period and focus moves into its row. Close or Escape returns focus to the button that opened it. The toggle is the first Tab stop, in both states. */
export const RailKeyboard: Story = {
  name: 'Rail keyboard (roving, focus in and back)',
  render: () => <FocusFrame />,
};

function FocusFrame() {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState<string | undefined>();
  return (
    <div style={{ display: 'flex', height: '100vh', position: 'relative' }}>
      <TimelineRail
        label="Chat timeline"
        periods={periods}
        openLabel="Open timeline (Cmd+J)"
        closeLabel="Close timeline (Cmd+J)"
        expandShortcut="Meta+J"
        panelId="tl-focus"
        open={open}
        onSelectPeriod={(id) => {
          setFrom(id);
          setOpen(true);
        }}
        onToggle={() => {
          setFrom(undefined);
          setOpen((v) => !v);
        }}
      />
      {open ? (
        <TimelinePanel
          id="tl-focus"
          label="Timeline"
          title="Timeline"
          shortcut="Cmd+J"
          searchLabel="Search the whole chat"
          query=""
          clearLabel="Clear search"
          initialFocusId={from ? `tl-period-${from}` : undefined}
          onClose={() => setOpen(false)}
        >
          {periods.map((p) => (
            <TimelinePeriod key={p.id} id={`tl-period-${p.id}`} title={p.label.join(' ')} count={1} defaultOpen={false}>
              <TimelineTopic title="A topic" summary="Its summary." />
            </TimelinePeriod>
          ))}
        </TimelinePanel>
      ) : null}
    </div>
  );
}

function FilteredPanel({ on = [], streams = 3 }: { on?: string[]; streams?: number }) {
  const [selected, setSelected] = useState<string[]>(on);
  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <TimelinePanel
        label="Timeline"
        title="Timeline"
        shortcut="Cmd+J"
        searchLabel="Search the whole chat"
        query=""
        clearLabel="Clear search"
        filters={<StreamFilter {...sampleWords} streams={sampleStreams(streams)} selected={selected} onSelectedChange={setSelected} />}
        searchStatus={selected.length > 0 ? '3 of 12 topics.' : ''}
        searchStatusAction={{ label: 'Show all', onAction: () => setSelected([]) }}
      >
        <Tree />
      </TimelinePanel>
    </div>
  );
}

/** Filters under the search, outside the scrolling body; no chip on, so no status text. */
export const Filters: Story = { name: 'With filters', render: () => <FilteredPanel /> };
/** Two chips on: the status line says what is shown, then the link that clears the filter. */
export const FiltersOn: Story = { name: 'With filters on', render: () => <FilteredPanel on={['s1', 's3']} /> };
/** Streams that do not fit in two rows go under "+N". */
export const FiltersMany: Story = { name: 'With many filters', render: () => <FilteredPanel streams={10} /> };

const topicActions = (title: string) => ({
  onDetails: () => {},
  detailsLabel: `Read the details: ${title}`,
  detailsTooltip: 'Read the details',
  goToChatLabel: `Go to chat: ${title}`,
  goToChatTooltip: 'Go to chat',
});

/** A window too narrow to dock the panel: it lies over the chat, at its full width. */
export const OverlayWithTopicActions: StoryObj = {
  name: 'Narrow overlay with topic actions',
  render: () => (
    <div style={{ position: 'relative', width: 'var(--size-chat-min)', height: '100vh' }}>
      <TimelinePanel label="Timeline" title="Timeline" searchLabel="Search the whole chat" query="" clearLabel="Clear search" overlay>
        <TimelineList>
          <TimelinePeriod title="December" count={1}>
            <TimelinePeriod nested title="This week" count={3}>
              <TimelineTopic title="Moving the ACME sign-in flow to the new session store before the December release" summary="Ada wrote the plan." actions={topicActions('Sign-in flow')} />
              <TimelineTopic title="Terms update" summary="ACME left two comments." unavailableReason="Not in this chat" actions={topicActions('Terms update')} />
              <TimelineTopic title="Release notes" actions={topicActions('Release notes')} />
            </TimelinePeriod>
          </TimelinePeriod>
        </TimelineList>
      </TimelinePanel>
    </div>
  ),
};

const cardArgs = {
  open: true,
  inline: true,
  onClose: () => {},
  title: 'Login fix',
  closeLabel: 'Close',
  meta: ['Opened 3 Dec.'],
  summary: 'Ada merged the fix for the sign-in loop.',
  showLabel: 'Go to chat',
  resumeLabel: 'Resume',
};

export const CardGoToChat: StoryObj = {
  name: 'Card with and without messages',
  render: () => (
    <div className="ds-kit-stack">
      <ChapterCard {...cardArgs} />
      <ChapterCard {...cardArgs} showDisabledReason="Not in this chat" pickedUp={{ label: 'Picked up from: Pricing page', onClick: () => {}, unavailableReason: 'Not in this chat' }} />
    </div>
  ),
};

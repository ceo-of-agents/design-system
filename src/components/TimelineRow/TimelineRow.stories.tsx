import type { Meta, StoryObj } from '@storybook/react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { StateGrid } from '../_internal/controls-story-kit';
import { TextInput } from '../TextInput/TextInput';
import { Timeline, TimelinePeriod, TimelineTopic } from './TimelineRow';

const meta: Meta<typeof Timeline> = {
  title: 'Molecules/Timeline row',
  tags: ['autodocs'],
  component: Timeline,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The rows of a chat timeline. A period row is a compact Panel section header (chevron, label, count) that folds its topics. A topic row is a button that moves the thread to that topic: a title, a one or two line summary and, when the topic is stale, an "as of" note. The topic in view ("here") has a soft fill, a heavier label and `aria-current="location"`, never a coloured edge. A search hit sets the matched text in the heavier weight on the soft fill, and the count "{n} topics found" is read in a polite status after the search.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof Timeline>;

const topics = [
  { title: 'Login fix', summary: 'Nora (Engineering) merged the fix for the sign-in loop.', asOf: 'As of 3 Dec' },
  { title: 'Pricing page', summary: 'Ivo (Design) shared two layouts for the plans table.' },
  { title: 'Terms update', summary: 'Lena (Legal) reviewed the draft and left two comments.' },
];

function Demo() {
  const [query, setQuery] = useState('');
  const [here, setHere] = useState('Login fix');
  const shown = topics.filter((t) => !query || `${t.title} ${t.summary}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="ds-kit-narrow ds-kit-stack" style={{ justifyItems: 'stretch' }}>
      <TextInput variant="search" aria-label="Search the timeline" placeholder="Search the timeline" value={query} onChange={(e) => setQuery(e.target.value)} />
      <Timeline aria-label="Timeline" status={query ? `${shown.length} topics found` : ''}>
        <TimelinePeriod title="This week" count={shown.length}>
          {shown.map((t) => (
            <TimelineTopic key={t.title} {...t} here={here === t.title} highlight={query || undefined} onClick={() => setHere(t.title)} />
          ))}
        </TimelinePeriod>
        <TimelinePeriod title="Last week" count={1} defaultOpen={false}>
          <TimelineTopic title="Release notes" summary="Nora (Engineering) drafted the notes for the next release." />
        </TimelinePeriod>
      </Timeline>
    </div>
  );
}

export const PlaygroundStory: StoryObj = { name: "Playground", render: () => <Demo /> };

function Forced({ selector, cls, children }: { selector: string; cls: string; children: ReactNode }) {
  const node = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    node.current?.querySelector(selector)?.classList.add(cls);
  }, [selector, cls]);
  return <div ref={node}>{children}</div>;
}

const width = { width: 'var(--size-popover)' };

const periodStates = ['expanded', 'collapsed', 'hover', 'pressed', 'focus-visible'] as const;
type PeriodState = (typeof periodStates)[number];

function Period({ state }: { state: PeriodState }) {
  const forced = { hover: 'is-hover', pressed: 'is-pressed', 'focus-visible': 'is-focus' }[state as 'hover'] as string | undefined;
  const node = (
    <TimelinePeriod title="This week" count={2} defaultOpen={state !== 'collapsed'}>
      <TimelineTopic title="Login fix" summary="Nora (Engineering) merged the fix." />
    </TimelinePeriod>
  );
  return <div style={width}>{forced ? <Forced selector=".ds-section-head__toggle" cls={forced}>{node}</Forced> : node}</div>;
}

const topicStates = ['default', 'hover', 'pressed', 'focus-visible', 'here', 'found'] as const;
type TopicState = (typeof topicStates)[number];

function Topic({ state, note }: { state: TopicState; note: boolean }) {
  const cls = { hover: 'is-hover', pressed: 'is-pressed', 'focus-visible': 'is-focus' }[state as 'hover'] as string | undefined;
  return (
    <ul style={{ ...width, margin: 0, padding: 0, listStyle: 'none' }}>
      <TimelineTopic
        title="Login fix"
        summary="Nora (Engineering) merged the fix for the sign-in loop."
        asOf={note ? 'As of 3 Dec' : undefined}
        className={cls}
        here={state === 'here'}
        highlight={state === 'found' ? 'fix' : undefined}
      />
    </ul>
  );
}

function Grid() {
  return (
    <div className="ds-kit-stack">
      <StateGrid
        states={periodStates.slice(0, 3)}
        rows={[{ label: 'Period row', render: (s: PeriodState) => <Period state={s} /> }]}
      />
      <StateGrid
        states={periodStates.slice(3)}
        rows={[{ label: 'Period row', render: (s: PeriodState) => <Period state={s} /> }]}
      />
      {[topicStates.slice(0, 3), topicStates.slice(3)].map((states) => (
        <StateGrid
          key={states.join()}
          states={states}
          rows={[
            { label: 'Topic row', render: (s: TopicState) => <Topic state={s} note={false} /> },
            { label: 'Topic row, stale note', render: (s: TopicState) => <Topic state={s} note /> },
          ]}
        />
      ))}
    </div>
  );
}

export const DatesSummaryAndFlash: Story = {
  name: 'Date range, closed summary and found flash',
  render: () => (
    <div className="ds-kit-narrow ds-kit-stack" style={{ justifyItems: 'stretch' }}>
      <Timeline aria-label="Timeline">
        <TimelinePeriod title="December" count={3} defaultOpen closedSummary="Pricing, terms and the login fix">
          <TimelineTopic title="Login fix" dateRange="14 to 20 Dec" summary="Nora merged the fix for the sign-in loop." flash />
        </TimelinePeriod>
        <TimelinePeriod title="November" count={2} defaultOpen={false} closedSummary="Release notes and the first beta plan">
          <TimelineTopic title="Release notes" dateRange="2 to 9 Nov" />
        </TimelinePeriod>
      </Timeline>
    </div>
  ),
};

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

const act = (title: string) => ({
  onDetails: () => {},
  detailsLabel: `Read the details: ${title}`,
  detailsTooltip: 'Read the details',
  goToChatLabel: `Go to chat: ${title}`,
  goToChatTooltip: 'Go to chat',
});

const longTitle = 'Moving the ACME sign-in flow to the new session store before the December release';

function ActionRows() {
  return (
    <Timeline aria-label="Timeline">
      <TimelinePeriod title="This week" count={5}>
        <TimelineTopic title="Login fix" dateRange="14 to 20 Dec" summary="Ada merged the fix for the sign-in loop." asOf="As of 3 Dec" actions={act('Login fix')} />
        <TimelineTopic title="Pricing page" summary="Ada shared two layouts for the plans table." here actions={act('Pricing page')} />
        <TimelineTopic title="Terms update" summary="ACME left two comments on the draft." unavailableReason="Not in this chat" actions={act('Terms update')} />
        <TimelineTopic title={longTitle} summary="The title wraps to two lines, then an ellipsis." actions={act(longTitle)} />
        <TimelineTopic title="Release notes" actions={act('Release notes')} />
      </TimelinePeriod>
    </Timeline>
  );
}

export const WithActions: Story = {
  name: 'Details and chat buttons',
  render: () => (
    <div style={{ width: 'var(--size-timeline-panel)' }}>
      <ActionRows />
    </div>
  ),
};

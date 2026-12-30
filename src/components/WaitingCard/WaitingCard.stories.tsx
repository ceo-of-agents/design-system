import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { AppShell } from '../AppShell/AppShell';
import { Button } from '../Button/Button';
import { Link } from '../Link/Link';
import { MarkdownBody } from '../MarkdownBody/MarkdownBody';
import { WaitingList } from '../WaitingList/WaitingList';
import { WaitingProblemCard } from '../WaitingProblemCard/WaitingProblemCard';
import { streamColorNames } from '../../stream-colors';
import { TagChip } from '../_internal/tag-chip';
import { WaitingCard } from './WaitingCard';
import type { WaitingCardProps } from './WaitingCard';
import { askOwner, hostileQuote, italianLabels, reportCard, reportQuote, reportSource, sampleLabels } from './sample';

const meta: Meta<typeof WaitingCard> = {
  title: 'Organisms/WaitingCard',
  tags: ['autodocs'],
  component: WaitingCard,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A thing that waits on you. Approve, Decline, Done and an option run the approve sequence: the actions fade out, then a pending row fades in at the same height (a check draws before the label, never for Decline) with an Undo button and a bar that drains linearly over the undo window; focus moves to Undo, and back to the action button after an undo. When the window ends the row reads a spinner and "Sent to {name}". Only the first card in a list carries the one primary button. Under reduced motion every step is an instant change or a one-frame fade, the check shows complete, and the bar still drains linearly (it is progress); the state is the label and Undo.',
      },
    },
  },
  args: {
    kind: 'approve',
    kindLabel: 'Approve',
    title: 'Approve the launch copy',
    body: 'The draft of the launch note is ready for a last read before it goes out.',
    status: 'Status: ready for review',
    avatar: { name: 'Research', kind: 'department' },
    ageLabel: '3 d',
    ageTooltip: 'Waiting since 12 Dec',
      labels: sampleLabels,
    primary: true,
  },
};
export default meta;
type Story = StoryObj<typeof WaitingCard>;

const narrow = (Story: () => JSX.Element) => <div style={{ maxWidth: 'var(--size-panel-side)' }}><Story /></div>;

export const Approve: Story = { decorators: [narrow] };
export const HighUrgencyOverdue: Story = { args: { urgency: 'high', urgencyLabel: 'High', ageLabel: '1 day overdue', overdue: true }, decorators: [narrow] };
export const Task: Story = { args: { kind: 'task', kindLabel: 'Your task', title: 'Send the weekly note', primary: false }, decorators: [narrow] };
export const Decide: Story = {
  args: {
    kind: 'decide',
    kindLabel: 'Decide',
    title: 'Pick a launch date',
    primary: false,
    options: [
      { key: 'A', label: 'Friday 17 January' },
      { key: 'B', label: 'Monday 20 January' },
      { key: 'C', label: 'Wednesday 22 January' },
      { key: 'D', label: 'Friday 24 January' },
    ],
  },
  decorators: [narrow],
};
export const DecideLongOptions: Story = {
  args: { ...Decide.args, longOptions: true, options: [{ key: 'A', label: 'Ship the full redesign with the new onboarding flow' }, { key: 'B', label: 'Ship only the new navigation and keep the old onboarding' }] },
  decorators: [narrow],
};
export const DecideAnswer: Story = { args: { kind: 'decide', kindLabel: 'Decide', options: [], primary: true }, decorators: [narrow] };
export const Neutral: Story = { args: { kind: 'neutral', kindLabel: '', primary: false }, decorators: [narrow] };
export const Compact: Story = { args: { compact: true }, decorators: [narrow] };
export const Openable: Story = { args: { onOpen: () => undefined }, decorators: [narrow] };
export const LongBody: Story = {
  args: { bodyOverflows: true, body: 'The draft of the launch note is ready for a last read before it goes out. It covers the new navigation, the faster start and the changes to the settings page. Please check the tone of the second paragraph and the three links at the end, then tell me whether it can go out today or should wait for the screenshots that are still being prepared.' },
  decorators: [narrow],
};
export const Active: Story = {
  args: { active: true },
  decorators: [narrow],
  parameters: {
    docs: {
      description: {
        story: 'A card enters (base, appear, distance md) and its violet marker draws down the leading edge once (fold, draw). It never loops. Reload the story to see it again.',
      },
    },
  },
};
export const Leaving: Story = {
  render: function Render(args) {
    const [leaving, setLeaving] = useState(false);
    return (
      <div style={{ maxWidth: 'var(--size-panel-side)', display: 'grid', gap: 'var(--space-12)' }}>
        <Button size="sm" onClick={() => setLeaving((on) => !on)}>
          {leaving ? 'Bring it back' : 'Let the card leave'}
        </Button>
        <WaitingCard {...args} leaving={leaving} />
      </div>
    );
  },
  parameters: { docs: { description: { story: 'The content fades out (fast, exit), then the slot closes (fold, move) and the cards below follow.' } } },
};
export const RichText: Story = {
  args: {
    body: undefined,
    bodyContent: (
      <>
        Read <a href="https://example.com/spec">the launch spec</a>, check the <strong>second paragraph</strong> and tell me if it can go out.
      </>
    ),
  },
  decorators: [narrow],
};
export const InlineMarkdown: Story = {
  parameters: { docs: { description: { story: '`titleContent` and `bodyContent` take `<MarkdownBody inline>`: bold, inline code and links flow in the line, and the body keeps its three-line clamp.' } } },
  args: {
    titleContent: (
      <MarkdownBody inline>
        Approve the <strong>launch</strong> copy in <code>notes.md</code>
      </MarkdownBody>
    ),
    body: undefined,
    bodyContent: (
      <MarkdownBody inline>
        <p>
          Read <Link href="https://example.com/spec">the launch spec</Link>, check the <strong>second paragraph</strong>, run <code>npm test</code> and <em>tell me</em> if it can go out. The draft of the note is ready for a last read before it goes out to everyone on the list, and the checklist below still has two open items.
        </p>
      </MarkdownBody>
    ),
  },
  decorators: [narrow],
};
export const LongTitleNoBody: Story = {
  parameters: { docs: { description: { story: 'With no body, a long title takes the three-line clamp and Show more.' } } },
  args: {
    body: undefined,
    status: undefined,
    bodyOverflows: true,
    title: 'Check the draft of the launch note, the three links at the end and the tone of the second paragraph, then tell me whether it can go out today or should wait for the screenshots that are still being prepared',
  },
  decorators: [narrow],
};
const openStream = (name: string) => ({ tagLabel: name, tagActionLabel: `Apri lo stream: ${name}`, onTagClick: () => undefined });

export const TagButton: Story = {
  name: 'Tag button states',
  parameters: { docs: { description: { story: '`onTagClick` with `tagActionLabel` makes the tag chip a button that opens what it names. `tagColor` fills it; without one it is a neutral outline. At rest, hover, pressed and focus; hover and pressed underline the name.' } } },
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, max-content)', gap: 'var(--space-12) var(--space-24)', justifyItems: 'start' }}>
      {[...streamColorNames, undefined].flatMap((color) =>
        [undefined, 'is-hover', 'is-pressed', 'is-focus'].map((state) => (
          <TagChip key={`${color}-${state}`} color={color} className={state} label={`Open stream: ${color ?? 'neutral'}`} onClick={() => undefined}>
            {color ?? 'neutral'}
          </TagChip>
        )),
      )}
    </div>
  ),
};

const streamCards = (args: WaitingCardProps, width: string) => (
  <div style={{ width, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 'var(--space-12)' }}>
    <WaitingCard {...args} compact labels={italianLabels} kindLabel="Approva" ageLabel="3 g" onOpen={() => undefined} tagColor="blue" {...openStream('Sito')} />
    <WaitingCard {...args} compact labels={italianLabels} kindLabel="Approva" ageLabel="3 g" primary={false} urgency="high" urgencyLabel="Alta" tagColor="navy" {...openStream('Lancio della versione beta')} />
    <WaitingCard {...args} compact labels={italianLabels} kind="task" kindLabel="Da fare" ageLabel="oggi" primary={false} urgency="low" urgencyLabel="Bassa" tagColor="pink" {...openStream('Rinnovo del contratto con i fornitori di zona')} />
    <WaitingCard {...args} compact labels={italianLabels} kindLabel="Approva" ageLabel="3 g" primary={false} {...openStream('Contratti con i fornitori')} />
  </div>
);

export const TagButtonOnCards: Story = {
  name: 'Tag button on cards, 300 wide',
  parameters: { docs: { description: { story: 'The button is on the first line when the whole name fits there, else alone on a second line. Only a name longer than that line is cut, with a tooltip. High, Low and the age stay on the first line.' } } },
  render: (args) => streamCards(args, 'var(--size-panel-side)'),
};
export const TagButtonOnNarrowCards: Story = {
  name: 'Tag button on cards, 256 wide',
  render: (args) => streamCards(args, 'var(--size-panel-side-min)'),
};
export const AvatarButton: Story = {
  parameters: { docs: { description: { story: '`onAvatarClick` with `avatarLabel` makes the avatar a button. It does not open the card.' } } },
  args: { onAvatarClick: () => undefined, avatarLabel: 'Change look' },
  decorators: [narrow],
};
export const ControlledPending: Story = {
  parameters: { docs: { description: { story: '`pending` is owned by the app: set an action with stage `undo` or `sent`, or `null` to reset. The card runs no window of its own.' } } },
  render: function Render(args) {
    const [pending, setPending] = useState<WaitingCardProps['pending']>(null);
    return (
      <div style={{ display: 'grid', gap: 'var(--space-8)' }}>
        <WaitingCard {...args} pending={pending} onAction={(action) => setPending({ action, stage: 'undo' })} onUndo={() => setPending(null)} />
        <Button variant="quiet" size="sm" onClick={() => setPending((p) => (p ? { ...p, stage: 'sent' } : p))}>
          Mark sent
        </Button>
        <Button variant="quiet" size="sm" onClick={() => setPending(null)}>
          Reset
        </Button>
      </div>
    );
  },
  decorators: [narrow],
};
export const Disabled: Story = { args: { disabledReason: 'Waiting for the department to finish.' }, decorators: [narrow] };

const child = (title: string): WaitingCardProps => ({ ...(meta.args as WaitingCardProps), title, body: undefined, status: undefined, primary: false });
export const Group: Story = {
  args: {
    kind: 'group',
    kindLabel: 'Group',
    title: 'Launch checklist',
    groupCount: 2,
    primary: false,
    groupItems: (
      <>
        <WaitingCard {...child('Approve the launch copy')} />
        <WaitingCard {...child('Approve the pricing page')} kind="approve" />
      </>
    ),
  },
  decorators: [narrow],
};
export const GroupClosed: Story = {
  args: { ...(Group.args as WaitingCardProps), groupDefaultOpen: false },
  decorators: [narrow],
};
export const NestedUnderActions: Story = {
  args: {
    groupCount: 2,
    groupItems: (
      <>
        <WaitingCard {...child('Check the headline')} kind="task" />
        <WaitingCard {...child('Check the links')} kind="task" />
      </>
    ),
  },
  decorators: [narrow],
};

/** The card of an item born from a run's report: nothing from the meta args but what `reportCard` says. */
const fromReport = (props: Partial<WaitingCardProps> = {}): Story => ({
  args: { ...reportCard, body: undefined, status: undefined, ageTooltip: undefined, primary: false, ...props },
  decorators: [narrow],
});

export const FromReportDecide: Story = {
  ...fromReport(),
  parameters: {
    docs: {
      description: {
        story: '`tagLabel`, `source`, `quote` and `actions`. The body is the app\'s own words; the quote is the run\'s, smaller, with a leading bar, and always plain text.',
      },
    },
  },
};
export const FromReportApprove: Story = fromReport({
  kind: 'approve',
  kindLabel: 'Approve',
  title: 'Send the weekly summary to the team',
  body: 'The summary is written and waits for your OK.',
  quote: 'I left out the two refunds that are still open, so the total may go down next week.',
  actions: [],
  primary: true,
});
export const FromReportTask: Story = fromReport({
  kind: 'task',
  kindLabel: 'Your task',
  title: 'Add the missing prices to the sheet',
  quote: 'Three rows have no price and I could not find one anywhere.',
});

const reportChildren = (
  <>
    <WaitingCard {...reportCard} compact tagLabel={undefined} source={undefined} ageLabel={undefined} />
    <WaitingCard
      compact
      kind="task"
      kindLabel="Your task"
      title="Add the missing prices to the sheet"
      quote="Three rows have no price and I could not find one anywhere."
      actions={[askOwner]}
      labels={sampleLabels}
    />
  </>
);
const reportGroup: WaitingCardProps = {
  kind: 'group',
  kindLabel: 'Group',
  tagLabel: 'Scheduled',
  title: 'Weekly numbers: 2 things for you',
  source: reportSource,
  actions: [askOwner],
  groupCount: 2,
  groupItems: reportChildren,
  labels: sampleLabels,
};
export const FromReportGroup: Story = fromReport({ ...reportGroup, quote: undefined, avatar: undefined, ageLabel: undefined });

export const FromReportHostileQuote: Story = {
  ...fromReport({ quote: hostileQuote }),
  parameters: { docs: { description: { story: 'What a run wrote stays text: no markup, no links, and a direction override cannot reorder anything outside the quote.' } } },
};

const longNames: WaitingCardProps[] = [
  {
    ...reportCard,
    urgency: 'high',
    urgencyLabel: 'High',
    ageLabel: '1 day overdue',
    overdue: true,
    source: { ...reportSource, label: 'From Collect the questions customers asked about plans, refunds and invoices, run yesterday at 09:00' },
    actions: [{ ...askOwner, label: 'Ask Alexandra Bartholomew-Castellanos (Customer support)' }],
  },
  {
    ...reportCard,
    kind: 'approve',
    kindLabel: 'Da approvare',
    tagLabel: 'Programmati',
    urgency: 'high',
    urgencyLabel: 'Alta',
    ageLabel: 'in ritardo di 1 giorno',
    overdue: true,
    title: 'Quale totale dei nuovi clienti è quello giusto?',
    source: { label: 'Da Riepilogo_settimanale_delle_richieste_di_rimborso, esecuzione di ieri alle 09:00', href: 'https://example.com/run/2', externalHint: 'si apre nel browser' },
    quote: 'Le due tabelle riportano 41 e 44 nuovi clienti: non so quale usare.',
    actions: [{ ...askOwner, label: 'Chiedi a Leonardo (Amministrazione e contabilità)' }],
    labels: italianLabels,
  },
];
export const FromReportLongNames: Story = {
  render: () => (
    <div style={{ maxWidth: 'var(--size-panel-side)', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 'var(--space-16)' }}>
      {longNames.map((card) => (
        <WaitingCard key={card.title} {...card} compact />
      ))}
    </div>
  ),
};

function InShell({ initial }: { initial: number | null }) {
  const [width, setWidth] = useState(initial);
  return (
    <div style={{ height: 'var(--size-viewport)', maxHeight: '100vh' }}>
      <AppShell
        rail={<div style={{ height: '100%', background: 'var(--color-bg-side)' }} />}
        topBar={<header style={{ height: 'var(--size-topbar)' }} />}
        side={
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', padding: 'var(--space-16) var(--space-12)' }}>
            <WaitingList title="Waiting on you" count={4} countLabel="4 waiting on you" focusViewLabel="Open focus view" emptyLabel="Nothing waiting on you">
              <WaitingCard compact kind="approve" kindLabel="Approve" title="Approve the launch copy" body="The draft of the launch note is ready for a last read." labels={sampleLabels} primary />
              <WaitingCard {...reportCard} compact quote={`${reportQuote} The first table was updated on Monday, the second one on Friday, and neither says which refunds it counts.`} />
              <WaitingCard {...reportGroup} compact />
              <WaitingProblemCard compact title="Customer questions: the last run failed" chipLabel="Scheduled" actions={[{ id: 'run', label: 'Run again' }]} dismiss={{ label: 'Dismiss' }} />
            </WaitingList>
          </div>
        }
        sideOpen
        sideLabel="Side panel"
        sideResize={{
          width,
          label: 'Side panel width',
          valueText: (px) => `${px} pixels`,
          hint: 'Drag to change the width. Double click to reset it.',
          onCommit: setWidth,
        }}
      >
        <div />
      </AppShell>
    </div>
  );
}
export const FromReportInPanel: Story = { parameters: { layout: 'fullscreen' }, render: () => <InShell initial={null} /> };
export const FromReportInPanelWide: Story = { parameters: { layout: 'fullscreen' }, render: () => <InShell initial={480} /> };

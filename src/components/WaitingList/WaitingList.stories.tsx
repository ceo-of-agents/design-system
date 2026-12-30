import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { durationMs } from '../_internal/motion';
import { WaitingCard } from '../WaitingCard/WaitingCard';
import { WaitingProblemCard } from '../WaitingProblemCard/WaitingProblemCard';
import type { WaitingCardProps } from '../WaitingCard/WaitingCard';
import { sampleLabels } from '../WaitingCard/sample';
import { SegmentedControl } from '../SegmentedControl/SegmentedControl';
import { WaitingGroupHead, WaitingList } from './WaitingList';

const meta: Meta<typeof WaitingList> = {
  title: 'Organisms/WaitingList',
  tags: ['autodocs'],
  component: WaitingList,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The "Waiting on you" section of the side panel: a toggle with the count badge (violet, the one place) and the focus view button (only with `onOpenFocusView` and a count above zero), then the cards `space.12` apart, then the old-format hint. The first card with an affirmative action carries the one primary button; the rest are quiet. When the last card leaves, "Nothing waiting on you" fades in after its slot has closed; nothing celebrates.',
      },
    },
  },
  args: {
    title: 'Waiting on you',
    count: 3,
    countLabel: '3 waiting on you',
    focusViewLabel: 'Open focus view',
    focusViewShortcut: 'Cmd+Shift+F',
    onOpenFocusView: () => undefined,
    emptyLabel: 'Nothing waiting on you',
  },
};
export default meta;
type Story = StoryObj<typeof WaitingList>;

const base: WaitingCardProps = {
  kind: 'approve',
  kindLabel: 'Approve',
  title: 'Approve the launch copy',
  body: 'The draft of the launch note is ready for a last read.',
  avatar: { name: 'Research', kind: 'department' },
  ageLabel: 'today',
  labels: sampleLabels,
  compact: true,
};
const cards: Array<WaitingCardProps & { id: string }> = [
  { ...base, id: '1', primary: true, urgency: 'high', urgencyLabel: 'High', active: true },
  { ...base, id: '2', title: 'Pick a launch date', kind: 'decide', kindLabel: 'Decide', options: [{ key: 'A', label: 'Friday' }, { key: 'B', label: 'Monday' }] },
  { ...base, id: '3', title: 'Send the weekly note', kind: 'task', kindLabel: 'Your task' },
];

export const Default: Story = {
  render: (args) => (
    <div style={{ maxWidth: 'var(--size-panel-side)' }}>
      <WaitingList {...args}>
        {cards.map(({ id, ...card }) => (
          <WaitingCard key={id} {...card} />
        ))}
      </WaitingList>
    </div>
  ),
};

export const Empty: Story = {
  args: { count: 0, countLabel: '0 waiting on you' },
  render: (args) => (
    <div style={{ maxWidth: 'var(--size-panel-side)' }}>
      <WaitingList {...args} />
    </div>
  ),
};

export const OldFormat: Story = {
  args: { count: 1, oldFormatHint: 'These items have no action buttons because this org uses an older format. Update the org to add them.' },
  render: (args) => (
    <div style={{ maxWidth: 'var(--size-panel-side)' }}>
      <WaitingList {...args}>
        <WaitingCard {...base} kind="neutral" kindLabel="" />
      </WaitingList>
    </div>
  ),
};

export const OnlyProblems: Story = {
  name: 'Only problem cards, no focus view',
  args: { count: 2, countLabel: '2 waiting on you', onOpenFocusView: undefined },
  parameters: { docs: { description: { story: 'With only `WaitingProblemCard`s a focus view has nothing to show, so the app gives no `onOpenFocusView` and the section has no button.' } } },
  render: (args) => (
    <div style={{ maxWidth: 'var(--size-panel-side)' }}>
      <WaitingList {...args}>
        {['Customer questions', 'Weekly summary'].map((task) => (
          <WaitingProblemCard
            key={task}
            compact
            title={`${task}: the last run failed`}
            chipLabel="Scheduled"
            actions={[{ id: 'run', label: 'Run again', onClick: () => undefined }]}
            dismiss={{ label: 'Dismiss', onClick: () => undefined }}
          />
        ))}
      </WaitingList>
    </div>
  ),
};

export const Grouped: Story = {
  name: 'Grouped, with a control',
  parameters: { docs: { description: { story: 'Cards under the heads of their groups, and the control that orders them. In a narrow panel the control takes a line of its own.' } } },
  render: function Render(args) {
    const [by, setBy] = useState('stream');
    const control = <SegmentedControl label="Group by" options={[{ value: 'urgency', label: 'Urgency' }, { value: 'stream', label: 'Stream' }]} value={by} onValueChange={setBy} />;
    const tag = { tagLabel: 'Beta launch', tagColor: 'blue' as const, tagActionLabel: 'Open stream: Beta launch', onTagClick: () => undefined };
    return (
      <div style={{ maxWidth: 'var(--size-panel-side)' }}>
        <WaitingList {...args} count={2} control={control}>
          {by === 'stream' ? <WaitingGroupHead key="beta" title="Beta launch" count={1} color="blue" onOpen={() => undefined} openLabel="Open stream: Beta launch, 1 waiting on you" /> : null}
          <WaitingCard {...base} title="Approve the launch copy" {...(by === 'urgency' ? tag : {})} />
          {by === 'stream' ? <WaitingGroupHead key="none" title="No stream" count={1} /> : null}
          <WaitingCard {...base} title="Send the weekly note" kind="task" kindLabel="Your task" />
        </WaitingList>
      </div>
    );
  },
};

export const ApproveAndLeave: Story = {
  name: 'Approve sequence, card leaves',
  parameters: {
    docs: {
      description: {
        story:
          'The whole sequence. Press Approve: the press scales, the actions give way to "Approving…" with a check that draws and an undo bar that drains linearly over the undo window. Undo restores the card. Otherwise it reads "Sent to Sam", then the card fades out, its height closes while the cards below follow, and the count changes once (a fall crossfades). The last card leaves a still empty state that fades in. Another card can be acted on at any time: each runs its own sequence. "Add a card" shows a new card entering with its violet marker drawing once (a rise pops the count); "Replay" starts again.',
      },
    },
  },
  render: function Render(args) {
    const [items, setItems] = useState(cards);
    const [leaving, setLeaving] = useState<string[]>([]);
    const [added, setAdded] = useState(0);
    const left = items.length - leaving.length;
    return (
      <div style={{ maxWidth: 'var(--size-panel-side)', display: 'grid', gap: 'var(--space-12)' }}>
        <div style={{ display: 'flex', gap: 'var(--space-8)' }}>
          <Button
            size="sm"
            onClick={() => {
              setAdded((n) => n + 1);
              setItems((current) => [...current, { ...base, id: `new-${added}`, title: `A new item (${added + 1})`, kind: 'task', kindLabel: 'Your task', active: true }]);
            }}
          >
            Add a card
          </Button>
          <Button
            size="sm"
            variant="quiet"
            onClick={() => {
              setItems(cards);
              setLeaving([]);
            }}
          >
            Replay
          </Button>
        </div>
        <WaitingList {...args} count={left} countLabel={`${left} waiting on you`}>
          {items.map(({ id, ...card }, index) => (
            <WaitingCard
              key={id}
              {...card}
              primary={index === 0}
              leaving={leaving.includes(id)}
              // The item leaves the list a moment after it was sent (the chief of staff's turn).
              onCommit={() => window.setTimeout(() => setLeaving((current) => [...current, id]), durationMs('panel'))}
              onLeft={() => setItems((current) => current.filter((item) => item.id !== id))}
            />
          ))}
        </WaitingList>
      </div>
    );
  },
};

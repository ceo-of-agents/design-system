import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { WaitingCard } from '../WaitingCard/WaitingCard';
import type { WaitingCardProps } from '../WaitingCard/WaitingCard';
import { sampleLabels } from '../WaitingCard/sample';
import { WaitingList } from './WaitingList';

const meta: Meta<typeof WaitingList> = {
  title: 'Organisms/WaitingList',
  tags: ['autodocs'],
  component: WaitingList,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The "Waiting on you" section of the side panel: a toggle with the count badge (violet, the one place) and the focus view button, then the cards `space.12` apart, then the old-format hint. The first card with an affirmative action carries the one primary button; the rest are quiet. When the last card leaves, "Nothing waiting on you" fades in after its slot has closed; nothing celebrates.',
      },
    },
  },
  args: {
    title: 'Waiting on you',
    count: 3,
    countLabel: '3 waiting on you',
    focusViewLabel: 'Open focus view',
    focusViewShortcut: 'Cmd+Shift+F',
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
  { ...base, id: '1', primary: true, urgency: 'high', urgencyLabel: 'High' },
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

export const ApproveAndLeave: Story = {
  name: 'Approve sequence, card leaves',
  render: function Render(args) {
    const [items, setItems] = useState(cards.slice(0, 2));
    const [leaving, setLeaving] = useState<string[]>([]);
    return (
      <div style={{ maxWidth: 'var(--size-panel-side)' }}>
        <WaitingList {...args} count={items.length - leaving.length} countLabel={`${items.length - leaving.length} waiting on you`}>
          {items.map(({ id, ...card }, index) => (
            <WaitingCard
              key={id}
              {...card}
              primary={index === 0}
              undoWindowMs={1500}
              leaving={leaving.includes(id)}
              onCommit={() => setLeaving((current) => [...current, id])}
              onLeft={() => setItems((current) => current.filter((item) => item.id !== id))}
            />
          ))}
        </WaitingList>
      </div>
    );
  },
};

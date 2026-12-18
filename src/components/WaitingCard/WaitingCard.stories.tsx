import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Button } from '../Button/Button';
import { WaitingCard } from './WaitingCard';
import type { WaitingCardProps } from './WaitingCard';
import { sampleLabels } from './sample';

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

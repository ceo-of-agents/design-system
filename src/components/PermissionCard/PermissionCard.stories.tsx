import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { PermissionCard } from './PermissionCard';

const meta: Meta<typeof PermissionCard> = {
  title: 'Organisms/PermissionCard',
  tags: ['autodocs'],
  component: PermissionCard,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The agent asks to run something. A neutral card: only Allow is filled while the card is the last item in the thread. When a rule is offered it can be edited before "Always allow" saves it. Once resolved the card gives way to a system line.',
      },
    },
  },
  args: {
    title: 'Permission needed',
    summary: 'Run a command in the project folder: npm test',
    rule: { label: 'Rule to save', value: 'Bash(npm test:*)' },
    allowLabel: 'Allow',
    alwaysAllowLabel: 'Always allow',
    denyLabel: 'Deny',
    changeLabel: 'Change how this org asks for permission',
  },
  decorators: [(Story) => <div style={{ maxWidth: 'var(--size-chat-max)' }}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof PermissionCard>;

export const Default: Story = {};
export const NoRule: Story = { args: { rule: undefined, alwaysAllowLabel: undefined, changeLabel: undefined } };
export const NotLast: Story = { args: { last: false } };
export const Resolved: Story = { args: { resolvedLabel: 'Permission: Bash(npm test:*)' } };
export const Leaving: Story = { args: { leaving: true } };
export const Unreadable: Story = {
  args: {
    unreadable: { message: 'The app could not show this question as a card. Claude can ask it in the chat instead.', askLabel: 'Ask in the chat instead' },
  },
};

/** A mini thread: the card, then a line below it, so the gap closing under the fold can be seen. */
function Demo({ resolved, count = 1 }: { resolved?: boolean; count?: number }) {
  const [cards, setCards] = useState(() => Array.from({ length: count }, (_, i) => ({ id: i, state: 'pending' as 'pending' | 'leaving' | 'resolved' | 'gone' })));
  const set = (id: number, state: 'pending' | 'leaving' | 'resolved' | 'gone') => setCards((cs) => cs.map((c) => (c.id === id ? { ...c, state } : c)));
  return (
    <div role="log" aria-label="Thread" style={{ display: 'grid', gap: 'var(--space-32)' }}>
      <p style={{ margin: 0 }}>The agent is waiting.</p>
      {cards
        .filter((c) => c.state !== 'gone')
        .map((c) => (
          <PermissionCard
            key={c.id}
            title="Permission needed"
            summary={`Run a command in the project folder: npm test (${c.id + 1})`}
            allowLabel="Allow"
            denyLabel="Deny"
            last={c.id === cards.length - 1}
            leaving={c.state === 'leaving'}
            resolvedLabel={resolved && (c.state === 'leaving' || c.state === 'resolved') ? 'Permission: Bash(npm test:*)' : undefined}
            onAllow={() => set(c.id, 'leaving')}
            onDeny={() => set(c.id, 'leaving')}
            onLeft={() => set(c.id, resolved ? 'resolved' : 'gone')}
          />
        ))}
      <p style={{ margin: 0 }}>Next message from the agent.</p>
      <Button variant="quiet" size="sm" onClick={() => setCards(Array.from({ length: count }, (_, i) => ({ id: i, state: 'pending' })))}>Reset</Button>
    </div>
  );
}

export const LeavingWithRemoval: Story = { name: 'Leaving: fade, fold, removal', decorators: [], render: () => <Demo /> };
export const LeavingIntoResolvedLine: Story = { name: 'Leaving into a resolved line', decorators: [], render: () => <Demo resolved /> };
export const TwoCardsInARow: Story = { name: 'Two cards in a row (focus moves to the next)', decorators: [], render: () => <Demo count={2} /> };
export const ReducedMotion: Story = {
  name: 'Reduced motion',
  decorators: [],
  parameters: { docs: { description: { story: 'With the system setting "Reduce motion" the exit takes one frame: no fold animation, the slot is at its end size and `onLeft` fires after that frame. Turn the setting on and press Allow.' } } },
  render: () => <Demo resolved />,
};

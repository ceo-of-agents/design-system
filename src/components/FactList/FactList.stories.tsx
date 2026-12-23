import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Card } from '../Card/Card';
import { asked, onClaude, ready, sharedWarning, knowsOrg } from '../_internal/scheduled-story-data';
import { FactList } from './FactList';
import type { FactLine } from './FactList';

const meta: Meta<typeof FactList> = {
  title: 'Molecules/FactList',
  tags: ['autodocs'],
  component: FactList,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'Rows of label and value with an optional heading and notes. The label stacks over the value when the list is narrow.' } },
  },
  decorators: [(Story) => <div style={{ maxWidth: 'var(--size-chat-max)' }}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof FactList>;

export const Rows: Story = {
  args: { items: [{ id: 'a', label: 'Runs on', value: 'Claude, even with this computer off' }, { id: 'b', label: 'When', value: 'Every weekday at 08:30, Rome time.', detail: 'It can start a few minutes late.' }] },
};
export const GroupsWithNotes: Story = {
  name: 'Groups with notes',
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-16)' }}>
      {[onClaude(), asked()].map(({ id, ...group }) => <FactList key={id} {...group} />)}
    </div>
  ),
};
export const WarningAndAction: Story = { name: 'Warning and action', args: { items: [{ ...knowsOrg, warning: sharedWarning }] } };
export const ConnectorsWithStates: Story = {
  name: 'Connectors with states',
  args: {
    items: [
      {
        id: 'uses',
        label: 'Can use',
        lines: [
          ready('chat', 'Team chat'),
          { id: 'docs', text: 'Documents', state: 'Not connected on this account', stateTone: 'action', action: { label: 'Connect', accessibleName: 'Connect Documents' } },
          { id: 'board', text: 'Board', state: 'Nora does not have it', stateTone: 'action', action: { label: 'Ask Sam' } },
          { id: 'mail', text: 'Mail', state: 'Not known', stateTone: 'unknown' },
        ],
      },
    ],
  },
};

function Boxes() {
  const [on, setOn] = useState<Record<string, boolean>>({ chat: true, docs: true, board: false });
  const lines: FactLine[] = [['chat', 'Team chat'], ['docs', 'Documents'], ['board', 'Board']].map(([id, text]) => ({
    ...ready(id!, text!),
    checkbox: { checked: on[id!]!, onChange: (checked) => setOn((all) => ({ ...all, [id!]: checked })) },
  }));
  return <FactList items={[{ id: 'uses', label: 'Can use', lines }]} />;
}
export const Checkboxes: Story = { render: () => <Boxes /> };
export const Difference: Story = {
  args: { items: [{ id: 'when', label: 'When', change: { nowLabel: 'Now', now: 'Every Monday at 09:00', newLabel: 'New', next: 'Every weekday at 09:00' } }] },
};
export const StackedNarrow: Story = {
  name: 'Stacked (narrow)',
  args: asked(),
  decorators: [(Story) => <div style={{ maxWidth: 'calc(var(--space-96) * 3)' }}><Story /></div>],
};
export const TrialResult: Story = {
  name: 'Trial result inside a Card',
  render: () => (
    <Card title="Trial: only reading tools were allowed">
      <FactList
        items={[
          { id: 'read', label: 'It read', value: '23 messages, from Monday 21 at 08:30 to today at 09:05' },
          { id: 'would', label: 'It would change', value: ['Can I change plan in the middle of the month?', 'Does the free trial need a card?', 'How do I add a second person?'] },
          { id: 'unsure', label: 'It was unsure about', value: 'A request for a school discount: it is not clear that it is a frequent question.' },
        ]}
        notes={['Not tried: writing to the page, and running on Claude with this computer off']}
      />
    </Card>
  ),
};
export const OnlyNotes: Story = { name: 'No rows (notes only)', args: { title: 'Set on Claude', items: [], notes: ['Nothing is set on Claude: you copy the instructions there yourself.'] } };

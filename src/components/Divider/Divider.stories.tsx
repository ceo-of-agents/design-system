import type { Meta, StoryObj } from '@storybook/react';
import { Divider } from './Divider';

const meta: Meta<typeof Divider> = {
  title: 'Components/Divider',
  tags: ['autodocs'],
  component: Divider,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'The one 1 px hairline between rows and sections, in the separator colour. Try space first. With `label` it is a day divider: a rule, a small muted label, a rule.' } },
  },
  args: { label: undefined },
};
export default meta;
type Story = StoryObj<typeof Divider>;

export const Playground: Story = {
  render: (args) => (
    <div style={{ width: 'var(--size-popover)' }}>
      <Divider {...args} />
    </div>
  ),
};

function Grid() {
  return (
    <div style={{ width: 'var(--size-popover)', display: 'grid', gap: 'var(--space-12)' }}>
      <span>Review pricing page</span>
      <Divider />
      <span>Update the report</span>
      <Divider label="12 December" />
      <span>Send the summary</span>
    </div>
  );
}

export const Both: Story = { name: 'Rule and day divider', render: () => <Grid /> };

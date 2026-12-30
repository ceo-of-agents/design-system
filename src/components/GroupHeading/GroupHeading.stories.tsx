import type { Meta, StoryObj } from '@storybook/react';
import { TextList } from '../TextList/TextList';
import { GroupHeading } from './GroupHeading';

const meta: Meta<typeof GroupHeading> = {
  title: 'Molecules/GroupHeading',
  tags: ['autodocs'],
  component: GroupHeading,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'The heading of a group in a page, with an optional muted note. The note goes under the title when it does not fit on its line.' } },
  },
  args: { title: 'Beta launch' },
};
export default meta;
type Story = StoryObj<typeof GroupHeading>;

export const Default: Story = {};
export const WithNote: Story = { name: 'With note', args: { note: 'Updated today' } };
export const Narrow: Story = {
  name: 'Narrow (note under the title)',
  args: { title: 'Bakery opening week', note: 'Updated on Monday at 09:00' },
  decorators: [(Story) => <div style={{ maxWidth: 'calc(var(--space-96) * 2)' }}><Story /></div>],
};
export const AboveAList: Story = {
  name: 'Above a TextList',
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-8)' }}>
      <GroupHeading title="Bakery" note="Updated today" headingId="group-heading-bakery" />
      <TextList
        aria-labelledby="group-heading-bakery"
        items={['The oven is booked for Friday.', 'Flour arrives on Monday.', 'The sign is still at the printer.']}
      />
    </div>
  ),
};

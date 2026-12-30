import type { Meta, StoryObj } from '@storybook/react';
import { FilterStatus } from './FilterStatus';

const meta: Meta<typeof FilterStatus> = {
  title: 'Molecules/FilterStatus',
  tags: ['autodocs'],
  component: FilterStatus,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'What a filter hides, then "Show all". Keep it mounted with an empty `text` while nothing is hidden, so that a screen reader announces the text when it arrives.' } },
  },
  args: { text: '6 hidden, 1 urgent.', actionLabel: 'Show all', onAction: () => undefined },
};
export default meta;
type Story = StoryObj<typeof FilterStatus>;

export const Default: Story = {};
export const Empty: Story = { args: { text: '' } };

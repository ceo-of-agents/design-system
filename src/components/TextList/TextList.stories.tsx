import type { Meta, StoryObj } from '@storybook/react';
import { TextList } from './TextList';

const meta: Meta<typeof TextList> = {
  title: 'Molecules/TextList',
  tags: ['autodocs'],
  component: TextList,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'A plain list of short texts, one paragraph each, at a reading width. With no items it draws nothing.' } },
  },
  args: { items: ['The oven is booked for Friday.', 'Flour arrives on Monday.', 'The sign is still at the printer.'] },
};
export default meta;
type Story = StoryObj<typeof TextList>;

export const Default: Story = {};
export const LongLines: Story = {
  name: 'Long lines',
  args: {
    items: [
      'The beta opens to the first twenty testers on Tuesday, after the welcome message has been read twice and the sign-up page has been tried on a phone with a slow connection.',
      'Two testers asked whether their notes are kept when they leave the beta, so the answer goes into the welcome message before anyone else is invited.',
      'https://example.com/bakery/orders/a-very-long-address-without-any-space-that-has-to-wrap-inside-the-list-and-never-push-it-wider',
    ],
  },
};
export const Narrow: Story = {
  args: LongLines.args,
  decorators: [(Story) => <div style={{ maxWidth: 'calc(var(--space-96) * 3)' }}><Story /></div>],
};

import type { Meta, StoryObj } from '@storybook/react';
import { DecisionRecordDialog } from './DecisionRecordDialog';

const meta: Meta<typeof DecisionRecordDialog> = {
  title: 'Organisms/DecisionRecordDialog',
  tags: ['autodocs'],
  component: DecisionRecordDialog,
  globals: { theme: 'dark' },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'One decision record, read only. The title is the dialog name; the optional summary comes first, then the record body as Markdown (its own first heading is not drawn). No footer and no action: Escape, the scrim and Close all close it. Drawn inline here; the real one renders in a portal.',
      },
    },
  },
  args: { open: true, inline: true, onClose: () => undefined, closeLabel: 'Close', title: 'Flat price for the beta', summary: 'The beta costs a flat amount per seat.' },
  render: (args) => (
    <DecisionRecordDialog {...args}>
      <h1>Flat price for the beta</h1>
      <h2>Decision</h2>
      <p>The beta is priced per seat, with no usage tiers, until the first paid release.</p>
      <h2>Why</h2>
      <ul>
        <li>Simple to explain.</li>
        <li>Easy to change later.</li>
      </ul>
    </DecisionRecordDialog>
  ),
};
export default meta;
type Story = StoryObj<typeof DecisionRecordDialog>;

export const Default: Story = {};
export const NoSummary: Story = { args: { summary: undefined } };
export const NoTitle: Story = { args: { title: 'Decision' } };

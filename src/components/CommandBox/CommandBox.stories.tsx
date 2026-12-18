import type { Meta, StoryObj } from '@storybook/react';
import { CommandBox } from './CommandBox';

const meta: Meta<typeof CommandBox> = {
  title: 'Organisms/CommandBox',
  tags: ['autodocs'],
  component: CommandBox,
  globals: { theme: 'dark' },
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'A command in code type on a soft surface, with two text buttons under it: copy and open a terminal. Used by the Get ready screen and the prerequisite banner.' } },
  },
  args: { command: 'claude update', copyLabel: 'Copy command', copiedLabel: 'Copied', copyFailedLabel: 'Could not copy', terminalLabel: 'Open Terminal' },
};
export default meta;
type Story = StoryObj<typeof CommandBox>;

export const Default: Story = {};
export const CopyOnly: Story = { args: { terminalLabel: undefined } };

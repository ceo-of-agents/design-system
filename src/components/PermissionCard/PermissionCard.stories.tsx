import type { Meta, StoryObj } from '@storybook/react';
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

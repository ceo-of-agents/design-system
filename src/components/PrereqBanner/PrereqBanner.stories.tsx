import type { Meta, StoryObj } from '@storybook/react';
import { PrereqBanner } from './PrereqBanner';

const meta: Meta<typeof PrereqBanner> = {
  title: 'Organisms/PrereqBanner',
  tags: ['autodocs'],
  component: PrereqBanner,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A warning banner between the top bar and the org body. It appears only for an org that passed the checks before and now fails one; a first-time failure shows the Get ready screen. Every failing check carries its fix, and every button is quiet because the banner shares its view with the composer.',
      },
    },
  },
  args: {
    title: 'Work is paused until this is fixed.',
    checkAgainLabel: 'Check again',
    checks: [{ id: 'auth', text: 'Claude Code is not signed in.', actionLabel: 'Sign in' }],
  },
};
export default meta;
type Story = StoryObj<typeof PrereqBanner>;

export const SignedOut: Story = {};

export const Several: Story = {
  args: {
    checks: [
      { id: 'auth', text: 'Claude Code is not signed in.', actionLabel: 'Sign in' },
      {
        id: 'update',
        text: 'Claude Code is out of date.',
        command: { command: 'claude update', copyLabel: 'Copy command', copiedLabel: 'Copied', copyFailedLabel: 'Could not copy', terminalLabel: 'Open Terminal' },
        linkLabel: 'How to update Claude Code',
        linkHref: 'https://example.com/update',
      },
      { id: 'addon', text: 'The add-on is not installed.', actionLabel: 'Install', actionLoadingLabel: 'Installing…', actionLoading: true },
    ],
  },
};

/** Narrower than `size.chat.min`: the fix and "Check again" stack together, in one row below the text. */
export const Narrow: Story = {
  render: (args) => (
    <div style={{ width: 'var(--size-popover)', maxWidth: '100%' }}>
      <PrereqBanner {...args} />
    </div>
  ),
};

export const Checking: Story = { args: { checkingAgain: true } };

import type { Meta, StoryObj } from '@storybook/react';
import { GetReadyScreen } from './GetReadyScreen';
import type { ReadyRow } from './GetReadyScreen';

const meta: Meta<typeof GetReadyScreen> = {
  title: 'Organisms/GetReadyScreen',
  tags: ['autodocs'],
  component: GetReadyScreen,
  globals: { theme: 'dark' },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The checklist of what the app needs before the first reply. Each row has a mark named by its state word, a purpose line, the state and its fix. One filled button per view: the first action of the first row that needs you; with none, Check again.',
      },
    },
  },
  args: {
    title: 'Get ready',
    subtitle: 'Here is everything this app needs, all at once. Each item marked below says what to do. When you have done it, click Check again.',
    checkAgainLabel: 'Check again',
    status: '2 things left',
  },
};
export default meta;
type Story = StoryObj<typeof GetReadyScreen>;

const copy = { copyLabel: 'Copy command', copiedLabel: 'Copied', copyFailedLabel: 'Could not copy' };

const rows: ReadyRow[] = [
  { id: 'cc', tone: 'done', purpose: 'Claude Code: the engine that runs your chief of staff.', text: 'Version 2.1 is installed.', stateWord: 'Done' },
  {
    id: 'auth',
    tone: 'action',
    purpose: 'Signed in: your Claude account.',
    text: 'You are not signed in yet.',
    stateWord: 'Needs your action',
    actions: [{ id: 'signin', label: 'Sign in' }],
  },
  {
    id: 'git',
    tone: 'failed',
    purpose: 'Git: keeps a history of your company’s files.',
    text: 'Git was not found on this computer.',
    stateWord: 'Check failed',
    command: { command: 'xcode-select --install', ...copy, terminalLabel: 'Open Terminal' },
  },
  {
    id: 'addon',
    tone: 'checking',
    purpose: 'Add-on: teaches Claude Code how your company works.',
    stateWord: 'Checking…',
  },
  { id: 'gh', tone: 'optional', purpose: 'GitHub: an online backup of your company.', text: 'You do not need it now. Your company works fine on this computer alone.', stateWord: 'Optional' },
];

export const NeedsYou: Story = { args: { rows } };

export const SigningIn: Story = {
  args: {
    rows: [
      {
        ...rows[1]!,
        tone: 'signing-in',
        text: 'Starting sign-in…',
        hints: ['If the page asks you to paste a code, do not paste it here: open Terminal, run claude auth login and finish there.'],
        stateWord: 'Signing in…',
        actions: [{ id: 'terminal', label: 'Open Terminal' }, { id: 'cancel', label: 'Cancel', ghost: true }],
      },
    ],
    status: '1 thing left',
  },
};

export const AllReady: Story = { args: { rows: [rows[0]!, rows[4]!], status: 'Everything is ready.' } };

export const Loading: Story = { args: { rows: [], loading: true, loadingLabel: 'Checking…' } };

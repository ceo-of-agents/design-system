import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { StatusMark } from './StatusMark';
import type { StatusTone } from './StatusMark';

const meta: Meta<typeof StatusMark> = {
  title: 'Components/StatusMark',
  tags: ['autodocs'],
  component: StatusMark,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A 12 px mark and a word. Done is the only place green appears; Needs action is amber and Failed red, each with an alert icon and a label in the same colour; Working is the one teal mark. Health is quiet: a muted check when everything is fine, the spinner while syncing, and an alert icon with a label when there is a problem. Never a bare green dot. The word always shows: colour is never the only cue.',
      },
    },
  },
  args: { tone: 'done', children: 'Done' },
  argTypes: { tone: { control: 'inline-radio', options: ['done', 'working', 'waiting', 'action', 'failed', 'fine', 'syncing'] } },
};
export default meta;
type Story = StoryObj<typeof StatusMark>;

export const Playground: Story = {};

const rows: Array<[string, StatusTone, string]> = [
  ['Done', 'done', 'Done'],
  ['Working', 'working', 'Working'],
  ['Working, live line (32 x 12)', 'live', 'Reading notes.md'],
  ['Waiting', 'waiting', 'Waiting'],
  ['Needs action', 'action', 'Needs action'],
  ['Failed', 'failed', 'Failed'],
  ['Health, fine', 'fine', 'hq OK'],
  ['Health, syncing', 'syncing', 'Syncing'],
  ['Health, warning', 'action', 'Needs sync'],
  ['Health, danger', 'failed', 'Problem'],
];

function Grid() {
  return (
    <StateGrid
      states={['default'] as const}
      rows={rows.map(([label, tone, text]) => ({ label, render: () => <StatusMark tone={tone}>{text}</StatusMark> }))}
    />
  );
}

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

export const BothThemes: Story = {
  name: 'State grid, light and dark',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <ThemeSplit>
      <Grid />
    </ThemeSplit>
  ),
};

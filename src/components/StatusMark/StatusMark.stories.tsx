import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { StatusMark } from './StatusMark';
import type { StatusTone } from './StatusMark';

const meta: Meta<typeof StatusMark> = {
  title: 'Components/StatusMark',
  component: StatusMark,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'An icon or dot and a short text. Success is green, warning amber, danger red; info and neutral are grey; Working is the one teal mark. The text always says the status: colour is never the only cue.',
      },
    },
  },
  args: { tone: 'success', children: 'Done' },
  argTypes: { tone: { control: 'inline-radio', options: ['success', 'warning', 'danger', 'info', 'neutral', 'working'] } },
};
export default meta;
type Story = StoryObj<typeof StatusMark>;

export const Playground: Story = {};

const rows: Array<[StatusTone, string]> = [
  ['success', 'Done'],
  ['warning', 'Needs a check'],
  ['danger', 'Failed'],
  ['info', 'In review'],
  ['neutral', 'Waiting'],
  ['working', 'Working'],
];

function Grid() {
  return (
    <StateGrid
      states={['default'] as const}
      rows={rows.map(([tone, text]) => ({ label: tone, render: () => <StatusMark tone={tone}>{text}</StatusMark> }))}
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

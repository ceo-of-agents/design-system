import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Spinner } from './Spinner';

const meta: Meta<typeof Spinner> = {
  title: 'Components/Spinner',
  component: Spinner,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The only thing that moves on its own: a faint ring with a three-quarter arc, one turn in 900 ms. Under reduced motion it is a still ring with the arc. With `label` it is a status region; without, it is decorative.',
      },
    },
  },
  args: { size: 16, label: 'Loading messages' },
  argTypes: { size: { control: 'inline-radio', options: [12, 16, 20] } },
};
export default meta;
type Story = StoryObj<typeof Spinner>;

export const Playground: Story = {};

function Grid() {
  return (
    <StateGrid
      states={['12', '16', '20'] as const}
      rows={[{ label: 'Spinner', render: (s: string) => <Spinner size={Number(s) as 12 | 16 | 20} label="Loading messages" /> }]}
    />
  );
}

export const StateGridStory: Story = { name: 'Size grid', render: () => <Grid /> };

export const BothThemes: Story = {
  name: 'Size grid, light and dark',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <ThemeSplit>
      <Grid />
    </ThemeSplit>
  ),
};

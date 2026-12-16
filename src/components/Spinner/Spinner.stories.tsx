import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Spinner } from './Spinner';

const meta: Meta<typeof Spinner> = {
  title: 'Components/Spinner',
  tags: ['autodocs'],
  component: Spinner,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The only thing that moves on its own: a faint ring with a three-quarter arc, one turn in 900 ms. Under reduced motion it is a still ring with the arc. With `label` it is an image with that name; without, it is decorative. It is never teal or violet, and it appears after a 300 ms `delay` (set `0` to show at once, as Button does) so quick work never flashes one; it is not decoration: use it for work in place, and a skeleton for content that is coming.',
      },
    },
  },
  args: { size: 16, label: 'Working', delay: 300 },
  argTypes: { size: { control: 'inline-radio', options: [12, 16] } },
};
export default meta;
type Story = StoryObj<typeof Spinner>;

export const Playground: Story = {};

function Grid() {
  return (
    <StateGrid
      states={['12', '16'] as const}
      rows={[{ label: 'Spinner', render: (s: string) => <Spinner size={Number(s) as 12 | 16} label="Working" delay={0} /> }]}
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

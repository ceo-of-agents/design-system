import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Icon } from './Icon';
import { iconNames } from './icons';

const meta: Meta<typeof Icon> = {
  title: 'Components/Icon',
  tags: ['autodocs'],
  component: Icon,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'One icon from the set. Decorative by default (hidden from assistive technology); pass `label` to make it an image with a name. Sizes 12, 16 and 20 on a 20 px grid, stroke 1.5, round caps, drawn in the current text colour.',
      },
    },
  },
  args: { name: 'search', size: 20 },
  argTypes: {
    name: { control: 'select', options: iconNames },
    size: { control: 'inline-radio', options: [12, 16, 20] },
  },
};
export default meta;
type Story = StoryObj<typeof Icon>;

export const Playground: Story = {};

const sizes = ['12', '16', '20'] as const;

function Grid() {
  return (
    <StateGrid
      states={sizes}
      rows={iconNames.map((n) => ({
        label: n,
        render: (s: (typeof sizes)[number]) => <Icon name={n} size={Number(s) as 12 | 16 | 20} />,
      }))}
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

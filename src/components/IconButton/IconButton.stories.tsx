import type { Meta, StoryObj } from '@storybook/react';
import { Glyph } from '../_internal/glyphs';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { IconButton } from './IconButton';
import type { IconButtonSize, IconButtonVariant } from './IconButton';

const meta: Meta<typeof IconButton> = {
  title: 'Components/IconButton',
  tags: ['autodocs'],
  component: IconButton,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'An icon alone, named by the required `label`. `toggled` makes it a toggle: on is a soft shape behind the icon, never a filled twin of the icon. `primary` is the send button of a view; `overlay` floats over images and the chat.',
      },
    },
  },
  args: { label: 'Close', variant: 'ghost', size: 'md', disabled: false, children: <Glyph name="close" /> },
  argTypes: {
    variant: { control: 'inline-radio', options: ['ghost', 'primary', 'overlay'] },
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md'] },
    toggled: { control: 'inline-radio', options: [undefined, true, false] },
    children: { control: false },
  },
};
export default meta;
type Story = StoryObj<typeof IconButton>;

export const Playground: Story = {};

const variants: IconButtonVariant[] = ['ghost', 'primary', 'overlay'];
const sizes: IconButtonSize[] = ['md', 'sm', 'xs'];
const states = ['default', 'hover', 'pressed', 'focus-visible', 'disabled', 'toggled', 'toggled hover'] as const;
type State = (typeof states)[number];

function cell(variant: IconButtonVariant, size: IconButtonSize, state: State) {
  const className =
    state === 'hover' || state === 'toggled hover' ? 'is-hover' : state === 'pressed' ? 'is-pressed' : state === 'focus-visible' ? 'is-focus' : undefined;
  return (
    <IconButton
      label="Search"
      variant={variant}
      size={size}
      className={className}
      disabled={state === 'disabled'}
      toggled={state.startsWith('toggled') ? true : undefined}
    >
      <Glyph name="search" />
    </IconButton>
  );
}

function Grid() {
  return (
    <StateGrid
      states={states}
      rows={variants.flatMap((variant) =>
        sizes.map((size) => ({
          label: `${variant} ${size}`,
          // Toggled is a ghost-only state: the other variants leave those cells empty.
          render: (s: State) => (s.startsWith('toggled') && variant !== 'ghost' ? '' : cell(variant, size, s)),
        })),
      )}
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

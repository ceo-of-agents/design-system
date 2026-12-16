import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Tooltip } from './Tooltip';
import type { TooltipPlacement } from './Tooltip';

const meta: Meta<typeof Tooltip> = {
  title: 'Components/Tooltip',
  tags: ['autodocs'],
  component: Tooltip,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Describes its trigger on hover and keyboard focus after a short delay (the base duration token). Escape or leaving hides it. It is an overlay, so it is the one atom that casts a shadow (`shadow.sm`, radius `sm`). Drawn beside the trigger without a portal: an ancestor with clipped overflow clips it.',
      },
    },
  },
  args: { content: 'Archive this thread', placement: 'top', shortcut: 'Cmd+E' },
  argTypes: {
    placement: { control: 'inline-radio', options: ['top', 'bottom', 'left', 'right'] },
    children: { control: false },
  },
};
export default meta;
type Story = StoryObj<typeof Tooltip>;

export const Playground: Story = {
  render: (args) => (
    <div style={{ padding: 'var(--space-72)' }}>
      <Tooltip {...args}>
        <Button>Archive</Button>
      </Tooltip>
    </div>
  ),
};

const placements: TooltipPlacement[] = ['top', 'bottom', 'left', 'right'];

function Grid() {
  return (
    <StateGrid
      states={['without shortcut', 'with shortcut'] as const}
      rows={placements.map((placement) => ({
        label: placement,
        render: (s: string) => (
          <div style={{ padding: 'var(--space-56) var(--space-96)' }}>
            <Tooltip forceOpen placement={placement} content="Archive this thread" shortcut={s === 'with shortcut' ? 'Cmd+E' : undefined}>
              <Button>Archive</Button>
            </Tooltip>
          </div>
        ),
      }))}
    />
  );
}

export const StateGridStory: Story = { name: 'Placement grid (forced open)', render: () => <Grid /> };

export const BothThemes: Story = {
  name: 'Placement grid, light and dark',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <ThemeSplit>
      <Grid />
    </ThemeSplit>
  ),
};

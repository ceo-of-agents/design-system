import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { ShortcutHint } from './ShortcutHint';

const meta: Meta<typeof ShortcutHint> = {
  title: 'Components/ShortcutHint',
  tags: ['autodocs'],
  component: ShortcutHint,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'A shortcut as plain muted words, in `small`: no keycap, no arrows or dots between hints, keys named in words, a comma between hints. Tie it to its field with `aria-describedby` where it describes that field.' } },
  },
  args: { children: 'Enter to send, Shift+Enter for a new line' },
};
export default meta;
type Story = StoryObj<typeof ShortcutHint>;

export const Playground: Story = {};

function Grid() {
  return (
    <StateGrid
      states={['default'] as const}
      rows={[
        { label: 'Single key', render: () => <ShortcutHint>Esc to close</ShortcutHint> },
        { label: 'Combination', render: () => <ShortcutHint>Cmd+J</ShortcutHint> },
        { label: 'Two hints', render: () => <ShortcutHint>Left and right arrows to move, Esc to close</ShortcutHint> },
      ]}
    />
  );
}

export const StateGridStory: Story = { name: 'Examples', render: () => <Grid /> };

export const BothThemes: Story = {
  name: 'Examples, light and dark',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <ThemeSplit>
      <Grid />
    </ThemeSplit>
  ),
};

import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { ShortcutHint } from './ShortcutHint';

const meta: Meta<typeof ShortcutHint> = {
  title: 'Components/ShortcutHint',
  component: ShortcutHint,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'A shortcut as plain muted text, in `small`. No keycap and no border: the quiet identity does not box a key inside a box.' } },
  },
  args: { children: 'Cmd K' },
};
export default meta;
type Story = StoryObj<typeof ShortcutHint>;

export const Playground: Story = {};

function Grid() {
  return (
    <StateGrid
      states={['default'] as const}
      rows={[
        { label: 'Single key', render: () => <ShortcutHint>E</ShortcutHint> },
        { label: 'Combination', render: () => <ShortcutHint>Cmd K</ShortcutHint> },
        { label: 'Beside an action', render: () => <span style={{ display: 'inline-flex', gap: 'var(--space-12)' }}>Search <ShortcutHint>Cmd K</ShortcutHint></span> },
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

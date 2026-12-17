import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { ForceState } from '../_internal/overlay-story-kit';
import { Popover } from './Popover';

const meta: Meta<typeof Popover> = {
  title: 'Components/Popover',
  tags: ['autodocs'],
  component: Popover,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A small non-modal dialog on the overlay surface: a title, key-value rows and one or two actions, 300 wide. The trigger carries `aria-haspopup="dialog"` and `aria-expanded`. Focus moves to its first control; Escape or a press outside closes it and returns focus to the trigger; Tab past the last control closes it. Keep it to facts; the first action is quiet because the view already has its primary.',
      },
    },
  },
  args: { label: 'Sync status', title: 'Everything is in sync', align: 'start' },
  argTypes: { align: { control: 'inline-radio', options: ['start', 'end'] }, trigger: { control: false }, actions: { control: false }, rows: { control: false } },
};
export default meta;
type Story = StoryObj<typeof Popover>;

const rows = [
  { label: 'Last sync', value: '2 minutes ago' },
  { label: 'Branch', value: 'main' },
  { label: 'Changes waiting', value: '0' },
];
const actions = (
  <>
    <Button size="sm">Check again</Button>
    <Button size="sm" variant="ghost">
      Open settings
    </Button>
  </>
);

export const Playground: Story = {
  args: { rows },
  render: (args) => (
    <div style={{ minHeight: 'calc(var(--space-96) * 3)' }}>
      <Popover {...args} actions={actions} trigger={<Button variant="ghost">Sync status</Button>} />
    </div>
  ),
};

const states = ['default', 'first control focus-visible'] as const;
type State = (typeof states)[number];

function cell(kind: 'rows and actions' | 'rows only' | 'one action', state: State) {
  const popover = (
    <Popover
      inline
      label="Sync status"
      title={kind === 'one action' ? 'Sync needs a check' : 'Everything is in sync'}
      rows={kind === 'one action' ? undefined : rows}
      actions={kind === 'rows only' ? undefined : kind === 'one action' ? <Button size="sm">Check again</Button> : actions}
    >
      {kind === 'one action' ? <p style={{ margin: 'var(--space-8) 0 0', color: 'var(--color-text-secondary)', font: 'var(--font-ui)' }}>The last check did not finish. Work is paused.</p> : null}
    </Popover>
  );
  return state === 'first control focus-visible' && kind !== 'rows only' ? <ForceState state="focus">{popover}</ForceState> : popover;
}

function Grid() {
  return (
    <StateGrid
      states={states}
      rows={(['rows and actions', 'rows only', 'one action'] as const).map((kind) => ({ label: kind, render: (s: State) => cell(kind, s) }))}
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

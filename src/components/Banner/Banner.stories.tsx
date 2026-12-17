import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { ForceState } from '../_internal/overlay-story-kit';
import type { ForcedState } from '../_internal/overlay-story-kit';
import { Banner } from './Banner';
import type { BannerTone } from './Banner';

const meta: Meta<typeof Banner> = {
  title: 'Components/Banner',
  tags: ['autodocs'],
  component: Banner,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'An inline message in its container: an icon, the text and one quiet small button that is the fix. Warning (default) is a prerequisite, danger a failure, neutral a notice. It fills its container and never floats, and status is never colour alone: the icon repeats it. A banner inserted while the person is in the view is `role="alert"`; one present on load is `role="status"`. Never use it for success (that is a toast), and show only the most urgent one.',
      },
    },
  },
  args: { tone: 'warning', actionLabel: 'Check again', children: 'Work is paused until this is fixed.', role: 'status' },
  argTypes: { tone: { control: 'inline-radio', options: ['warning', 'danger', 'neutral'] }, role: { control: 'inline-radio', options: ['status', 'alert'] } },
};
export default meta;
type Story = StoryObj<typeof Banner>;

export const Playground: Story = {};

const tones: Array<{ tone: BannerTone; text: string; action: string }> = [
  { tone: 'warning', text: 'Work is paused until this is fixed.', action: 'Check again' },
  { tone: 'danger', text: 'Sync failed. Your changes are not saved.', action: 'Try again' },
  { tone: 'neutral', text: '3 handoff notes are waiting.', action: 'Ask' },
];
const firstStates = ['default', 'action hover', 'action pressed'] as const;
const secondStates = ['action focus-visible', 'action loading'] as const;
type State = (typeof firstStates)[number] | (typeof secondStates)[number];
const forced: Partial<Record<State, ForcedState>> = { 'action hover': 'hover', 'action pressed': 'pressed', 'action focus-visible': 'focus' };

function cell(row: (typeof tones)[number], state: State) {
  const banner = (
    <Banner tone={row.tone} actionLabel={row.action} actionBusy={state === 'action loading'}>
      {row.text}
    </Banner>
  );
  const force = forced[state];
  return (
    <div style={{ width: 'var(--size-popover)' }}>{force ? <ForceState state={force}>{banner}</ForceState> : banner}</div>
  );
}

function Grid() {
  return (
    <div style={{ display: 'grid', gap: 'var(--space-16)' }}>
      <StateGrid states={firstStates} rows={tones.map((row) => ({ label: row.tone, render: (s: State) => cell(row, s) }))} />
      <StateGrid states={secondStates} rows={tones.map((row) => ({ label: row.tone, render: (s: State) => cell(row, s) }))} />
    </div>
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

export const InContainer: Story = {
  name: 'Fills its container (sits under the top bar)',
  render: () => (
    <div style={{ maxWidth: 'var(--size-measure)' }}>
      <Banner role="alert" actionLabel="Check again">
        Node is missing, so work cannot start. Install it, then check again.
      </Banner>
    </div>
  ),
};

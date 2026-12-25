import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid } from '../_internal/controls-story-kit';
import { UsageChip } from './UsageChip';
import type { UsageWindow } from './UsageChip';

const meta: Meta<typeof UsageChip> = {
  title: 'Organisms/UsageChip',
  tags: ['autodocs'],
  component: UsageChip,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'One button holds one chip per usage window. A click reads usage now. Normal is muted text on no fill; from 80% the chip takes the warning fill, from 100% the danger fill, and the text stays the same. A window can also have a `shortText`: `TopBar` shows it when a narrow bar with three windows has no room for the full texts. A stale reading (the last refresh failed, the previous reading stays) is drawn dimmed with `opacity.stale`; the tooltip says how old it is.',
      },
    },
  },
  args: {
    unknownText: 'Usage unknown',
    label: 'Plan usage: Session 62%, 2 h 5 min',
    windows: [{ id: 's', text: 'Session 62%, 2 h 5 min', percent: 62 }],
    tooltip: 'Session: 62% used, resets at 14:30 (in 2 h 5 min). Click to refresh now.',
  },
};
export default meta;
type Story = StoryObj<typeof UsageChip>;

export const Default: Story = {};

const sample: Record<string, UsageWindow[]> = {
  unknown: [],
  normal: [{ id: 's', text: 'Session 62%, 2 h 5 min', percent: 62 }],
  warning: [{ id: 's', text: 'Session 84%, 40 min', percent: 84 }],
  full: [{ id: 's', text: 'Session 100%, 12 min', percent: 100 }],
  'several windows': [
    { id: 's', text: 'Session 62%, 2 h 5 min', percent: 62 },
    { id: 'w', text: 'Week 81%, 3 d', percent: 81 },
  ],
};

export const Stale: Story = { args: { stale: true } };

export const States: Story = {
  render: () => (
    <StateGrid
      states={['chip', 'busy'] as const}
      rows={Object.entries(sample).map(([label, windows]) => ({
        label,
        render: (state) => (
          <UsageChip windows={windows} unknownText="Usage unknown" label={`Plan usage: ${label}`} busy={state === 'busy'} />
        ),
      }))}
    />
  ),
};

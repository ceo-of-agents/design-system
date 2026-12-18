import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid } from '../_internal/controls-story-kit';
import { HealthPopover } from './HealthPopover';
import type { HealthPopoverProps, HealthState } from './HealthPopover';

const meta: Meta<typeof HealthPopover> = {
  title: 'Organisms/HealthPopover',
  tags: ['autodocs'],
  component: HealthPopover,
  globals: { theme: 'dark' },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The health button and its popover. All is well reads as a muted check; no dot, no green. The state is always a word beside the mark, so colour is never the cue. The popover opens with the lead sentence, then sync lines, then actions.',
      },
    },
  },
  args: {
    state: 'sync',
    label: 'Needs sync',
    name: 'hq health: Needs sync',
    lead: 'Needs sync: 1 change here is not on GitHub yet.',
    syncLines: ['1 change here not on GitHub yet', 'Last synced 5 min ago'],
    actions: [{ id: 'sync', label: 'Sync', loadingLabel: 'Syncing…', variant: 'primary' }],
  },
};
export default meta;
type Story = StoryObj<typeof HealthPopover>;

export const Default: Story = {};

const okProps = { state: 'ok' as const, label: 'hq OK', name: 'hq health: hq OK', lead: 'hq OK: connected to GitHub.', syncLines: ['Last synced 2 min ago'] };

/** All healthy: a muted check and a word, no dot, no green. */
export const Ok: Story = {
  render: () => (
    <StateGrid
      states={['button', 'popover'] as const}
      rows={[{ label: 'all healthy', render: (column) => (column === 'button' ? <HealthPopover {...okProps} /> : <HealthPopover {...okProps} inline />) }]}
    />
  ),
};

const states: Record<HealthState, Partial<HealthPopoverProps> & { label: string; lead: string }> = {
  ok: { label: 'hq OK', lead: 'hq OK: connected to GitHub.', syncLines: ['Last synced 2 min ago'] },
  syncing: { label: 'Syncing', lead: 'Syncing: sending and getting changes from GitHub.' },
  local: {
    label: 'Local only',
    lead: 'Local only: your company is saved on this computer. A backup on GitHub is optional: connect it any time.',
    syncLines: ['Not synced yet'],
    actions: [{ id: 'connect', label: 'Connect to GitHub', disabled: true, tooltip: 'Coming in milestone 2' }],
  },
  attention: {
    label: 'Needs attention',
    lead: 'Needs attention: 1 Claude Code process is still running from an earlier app run.',
    processes: [{ id: '1', text: 'Claude Code left running from an earlier app run (process 4121, started 09:12)', stopLabel: 'Stop', stoppingLabel: 'Stopping…' }],
  },
  sync: {
    label: 'Needs sync',
    lead: 'Needs sync: 1 change here is not on GitHub yet.',
    syncLines: ['1 change here not on GitHub yet', 'Last synced 5 min ago'],
    actions: [{ id: 'sync', label: 'Sync', loadingLabel: 'Syncing…', variant: 'primary' }],
  },
  problem: {
    label: 'Problem',
    lead: 'Problem: this workspace and GitHub have different changes to the same files.',
    actions: [{ id: 'fix', label: 'Ask Nora to fix it', loadingLabel: 'Sent to Nora', variant: 'primary' }],
    rules: {
      summary: '1 saved permission rule is ignored',
      showLabel: 'Show',
      hideLabel: 'Hide',
      cleanUpLabel: 'Clean up',
      confirmQuestion: 'Remove 1 ignored rule from this org’s local settings?',
      confirmLabel: 'Remove',
      confirmingLabel: 'Removing…',
      cancelLabel: 'Cancel',
      groups: [{ heading: 'Too broad, saved on this computer', note: 'Claude Code reads these itself. Clean up removes them.', rules: ['Bash(*)'] }],
    },
  },
};

export const States: Story = {
  render: () => (
    <StateGrid
      states={['button', 'popover'] as const}
      rows={(Object.keys(states) as HealthState[]).map((state) => ({
        label: state,
        render: (column) => {
          const { label, ...rest } = states[state];
          const props = { state, label, name: `hq health: ${label}`, ...rest } as HealthPopoverProps;
          return column === 'button' ? <HealthPopover {...props} /> : <HealthPopover {...props} inline />;
        },
      }))}
    />
  ),
};

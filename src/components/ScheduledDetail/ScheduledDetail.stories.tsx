import type { Meta, StoryObj } from '@storybook/react';
import { Banner } from '../Banner/Banner';
import { ConfirmBar } from '../ConfirmBar/ConfirmBar';
import { RunRow } from '../RunRow/RunRow';
import { asked, instructions, knowsInstructions, knowsOrg, neverOrg, onClaude, orgRules, owner, requestsNote, revealNote, sampleRuns } from '../_internal/scheduled-story-data';
import { ScheduledDetail } from './ScheduledDetail';
import type { ScheduledDetailProps } from './ScheduledDetail';

const rows = sampleRuns.map(({ key, ...props }) => <RunRow key={key} {...props} />);
const runs = { title: 'Runs', note: 'This list may be missing some runs.', children: rows, earlier: { label: 'Show earlier runs' } };
const what = { title: 'What it does', groups: [onClaude({ ...knowsInstructions, action: undefined }), asked()], approved: 'Approved on 1 December', instructions };
const more: NonNullable<ScheduledDetailProps['more']> = {
  label: 'More actions',
  items: [
    { id: 'rename', label: 'Rename' },
    { id: 'open', label: 'Open on Claude' },
    { id: 'separator', separator: true },
    { id: 'delete', label: 'Delete', danger: true },
  ],
};

const meta: Meta<typeof ScheduledDetail> = {
  title: 'Organisms/ScheduledDetail',
  tags: ['autodocs'],
  component: ScheduledDetail,
  parameters: { layout: 'padded', docs: { description: { component: 'One scheduled task opened. The column around it sets the width and the padding.' } } },
  args: {
    name: 'Decisions from the channel',
    owner: { name: owner.name, avatar: owner.avatar },
    ownerLine: 'In charge: Nora (Product)',
    ownerNote: 'Prepares the instructions, explains the result, fixes problems.',
    frequency: 'Every weekday at 08:30',
    nextRun: 'Next: tomorrow at 08:30',
    actions: [{ id: 'run', label: 'Run now' }, { id: 'pause', label: 'Pause' }, { id: 'edit', label: 'Edit' }],
    more,
    runs,
    what,
  },
  decorators: [(Story) => <div style={{ maxWidth: 'var(--size-chat-max)' }}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof ScheduledDetail>;

const paused: Partial<ScheduledDetailProps> = { nextRun: undefined, actions: [{ id: 'resume', label: 'Resume' }, { id: 'edit', label: 'Edit' }] };

export const Full: Story = {};
export const Paused: Story = { args: paused };
export const EndedOneTime: Story = {
  name: 'Ended one-time',
  args: {
    name: 'Trial summary',
    frequency: 'Once, yesterday at 17:00',
    nextRun: undefined,
    actions: [{ id: 'again', label: 'Schedule again' }],
    more: { label: 'More actions', items: [{ id: 'open', label: 'Open on Claude' }, { id: 'remove', label: 'Remove from this list' }] },
    runs: { ...runs, children: rows.slice(0, 1), earlier: undefined },
  },
};
export const ProblemBanner: Story = {
  name: 'Problem banner',
  args: { problem: <Banner tone="danger" actionLabel="Open the full run" secondaryLabel="Run again">The last run failed.</Banner> },
};
export const InstructionsChanged: Story = {
  name: 'Instructions changed',
  args: {
    problem: (
      <Banner tone="neutral" actionLabel="See the update">
        Nora's instructions have changed. This task still follows the ones you approved.
      </Banner>
    ),
  },
};
export const NoReport: Story = {
  name: 'No report',
  args: { runs: { ...runs, children: [rows[1], rows[6]], earlier: undefined }, actions: [{ id: 'pause', label: 'Pause' }, { id: 'edit', label: 'Edit' }] },
};
export const NoRuns: Story = { name: 'No runs', args: { runs: { title: 'Runs', note: 'This list may be missing some runs.', emptyLabel: 'No run found yet.' } } };
export const RunAgain: Story = {
  name: 'Run again confirm',
  args: {
    problem: (
      <ConfirmBar
        question="Today's run already updated the page. Running again may add the same things twice."
        confirmLabel="Run again"
        cancelLabel="Cancel"
        onConfirm={() => {}}
        onCancel={() => {}}
        autoFocus={false}
      />
    ),
  },
};
export const WholeOrg: Story = {
  name: 'Whole org',
  args: { what: { ...what, groups: [onClaude({ ...knowsOrg, action: undefined }), asked({ never: { value: neverOrg } }, [requestsNote, revealNote, orgRules])] } },
};
export const AnotherAccount: Story = {
  name: 'Another account',
  args: {
    ...paused,
    problem: <Banner tone="neutral">These tasks are on another Claude account.</Banner>,
    what: {
      ...what,
      groups: [{ ...what.groups[0]!, items: what.groups[0]!.items.map((item) => (item.id === 'account' ? { ...item, value: 'Another Claude account' } : item)) }, asked()],
    },
  },
};
export const Narrow: Story = { decorators: [(Story) => <div style={{ maxWidth: 'calc(var(--space-96) * 3.5)' }}><Story /></div>] };
/** With no `actions` there is no button row: the menu ends the head. */
export const NoActions: Story = { name: 'No actions', args: { actions: undefined } };
export const NoActionsLongName: Story = {
  name: 'No actions, long name',
  args: { actions: undefined, name: 'Weekly comparison of the two customer tables, with the differences listed one by one and a note for each' },
};

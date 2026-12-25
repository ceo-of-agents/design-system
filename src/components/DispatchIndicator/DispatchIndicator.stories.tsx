import type { Meta, StoryObj } from '@storybook/react';
import { DepartmentList, DepartmentRow } from '../DepartmentRow/DepartmentRow';
import { DispatchList, HelpersBlock, RunningWorkSheet } from './DispatchIndicator';
import type { DispatchItem } from './DispatchIndicator';

const meta: Meta<typeof DispatchList> = {
  title: 'Organisms/Dispatch indicator',
  tags: ['autodocs'],
  component: DispatchList,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Dispatches are tasks the chief of staff sent out. They show as rows under a department row (a mark, then one text button with the state, the description and the time), in a Helpers block with a polite status head, and in the running work sheet, a full-window sheet with a facts list. Every state has its word: colour is never the only cue.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof DispatchList>;

const all: DispatchItem[] = [
  { id: '1', state: 'working', stateLabel: 'Working', description: 'Fix the login bug', time: '2 min' },
  { id: '2', state: 'done', stateLabel: 'Done', description: 'Update the pricing page', time: '12 min' },
  { id: '3', state: 'failed', stateLabel: 'Failed', description: 'Run the release checks', time: '20 min' },
  { id: '4', state: 'stopped', stateLabel: 'Stopped', description: 'Audit the dependencies', time: '1 h' },
  {
    id: '5',
    state: 'unknown',
    stateLabel: 'Unknown',
    description: 'Draft the changelog',
    time: '3 h',
    tooltip: 'The app lost track of this task (the app or Robin restarted). Ask Robin for its status.',
  },
];

export const AllStates: Story = {
  name: 'All states',
  render: () => <DispatchList label="Tasks dispatched to Sam" items={all} style={{ width: 'var(--size-panel-side)' }} />,
};

export const UnderDepartmentRow: Story = {
  name: 'Under a department row',
  render: () => (
    <div style={{ width: 'var(--size-panel-side)' }}>
      <DepartmentList label="Departments">
        <DepartmentRow name="Sam" role="Engineering" avatar={{ look: 'blue', icon: 'terminal' }} working workingLabel="Working" scheduleLabel="Scheduled: Sam" onSchedule={() => {}} skillsLabel="Skills: Sam" onSkills={() => {}} chatLabel="Chat: Sam" onChat={() => {}} />
      </DepartmentList>
      <DispatchList label="Tasks dispatched to Sam" items={all.slice(0, 2)} />
    </div>
  ),
};

export const Helpers: Story = {
  name: 'Helpers block',
  render: () => (
    <div style={{ width: 'var(--size-panel-side)' }}>
      <HelpersBlock label="Helpers of Robin" head="Robin: 2 helpers working" listLabel="Helpers" items={[all[0]!, { ...all[0]!, id: '6', description: 'Check the test output' }]} />
    </div>
  ),
};

export const HelpersFinished: Story = {
  name: 'Helpers finished',
  render: () => (
    <div style={{ width: 'var(--size-panel-side)' }}>
      <HelpersBlock label="Helpers of Robin" head="Robin: helpers finished" working={false} listLabel="Helpers" items={[all[1]!]} />
    </div>
  ),
};

export const Sheet: Story = {
  name: 'Running work sheet',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <RunningWorkSheet
      open
      inline
      onClose={() => {}}
      title="Running work"
      backLabel="Back"
      taskHeading="Task"
      task="Fix the login bug and add a test for it."
      nowHeading="Now"
      now="Reading the test output."
      facts={[
        { term: 'Who', value: 'Robin, sam-worker' },
        { term: 'State', value: 'Working' },
        { term: 'Elapsed', value: '2 min' },
      ]}
    />
  ),
};

export const SheetNoDescription: Story = {
  name: 'Running work sheet, ended without description',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <RunningWorkSheet
      open
      inline
      onClose={() => {}}
      title="Running work"
      backLabel="Back"
      taskHeading="Task"
      task="No description was given for this task."
      facts={[
        { term: 'Who', value: 'Sam' },
        { term: 'State', value: 'Done' },
      ]}
    />
  ),
};

export const LongLineNarrow: Story = {
  name: 'Long line in a narrow panel',
  parameters: { docs: { description: { story: 'The text cell is one line with an ellipsis and may shrink; the full line is in the row Tooltip on hover and focus. Nothing scrolls sideways.' } } },
  render: () => (
    <div style={{ width: 'var(--size-panel-side)', overflow: 'hidden' }}>
      <HelpersBlock
        label="Helpers of Robin"
        head="Robin: 2 helpers working"
        listLabel="Helpers"
        items={[
          { id: 'l1', state: 'working', stateLabel: 'Working', description: 'Read the app code for the setting that decides where the side panel scrolls', time: '2 min' },
          { id: 'l2', state: 'done', stateLabel: 'Done', description: 'Update the pricing page' },
        ]}
      />
    </div>
  ),
};

export const UnknownTime: Story = {
  name: 'Time unknown',
  render: () => <DispatchList label="Tasks dispatched to Sam" items={[{ id: 'u', state: 'unknown', stateLabel: 'Unknown', description: 'Update the docs', tooltip: 'The app lost track of this task.' }]} style={{ width: 'var(--size-panel-side)' }} />,
};

export const SheetTestIds: Story = {
  name: 'Running work sheet with test ids',
  parameters: { layout: 'fullscreen', docs: { description: { story: '`testId="work"` adds `data-testid` to the dialog and to `work-task`, `work-now`, `work-facts` and `work-close`.' } } },
  render: () => (
    <RunningWorkSheet open inline testId="work" onClose={() => {}} title="Running work" backLabel="Back" taskHeading="Task" task="Fix the login bug." nowHeading="Now" now="Reading the test output."
      facts={[{ term: 'Who', value: 'Robin' }, { term: 'State', value: 'Working' }]} />
  ),
};

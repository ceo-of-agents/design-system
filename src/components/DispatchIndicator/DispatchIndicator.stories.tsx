import type { ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { DepartmentList, DepartmentRow } from '../DepartmentRow/DepartmentRow';
import { DispatchList, HelpersBlock, RunningWorkSheet } from './DispatchIndicator';
import type { DispatchItem } from './DispatchIndicator';
import { ProcessLineList } from '../ProcessLine/ProcessLine';
import { longer, otherHelper, own, runs, same, trial } from './story-data';

const meta: Meta<typeof DispatchList> = {
  title: 'Organisms/Dispatch indicator',
  tags: ['autodocs'],
  component: DispatchList,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Dispatches are tasks the chief of staff sent out. Each row is a `ProcessLine`: the task on up to two lines, then the mark, the word of the state and the time. They show under a department row (with their helpers), in a Helpers block with a polite status head, and in the running work sheet, a full-window sheet with a facts list. In the sheet, show helpers with `<ProcessLineList showKind="full">` as a fact value. Every state has its word: colour is never the only cue.',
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
      <HelpersBlock label="Helpers of Robin" head="Robin: 2 at work" listLabel="Helpers" items={own(same, 2)} />
    </div>
  ),
};

export const HelpersFinished: Story = {
  name: 'Helpers finished',
  render: () => (
    <div style={{ width: 'var(--size-panel-side)' }}>
      <HelpersBlock label="Helpers of Robin" head="Robin: finished" listLabel="Helpers" items={own(same, 2).map((i) => ({ ...i, state: 'done' as const, stateLabel: 'Done' }))} />
    </div>
  ),
};

/** The panel at its narrowest (256), its default (300) and wide (420), where "Now" shows. */
function Panels({ children }: { children: (w: (text: string) => string) => ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-24)' }}>
      {[same, longer].map((w, n) => (
        <div key={n} style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-24)' }}>
          {/* The three widths a resizable side panel is checked at; 300 is the token. */}
          {['calc(var(--size-panel-side) - var(--space-40) - var(--space-4))', 'var(--size-panel-side)', 'calc(var(--size-panel-side) + var(--space-96) + var(--space-24))'].map((width, i) => (
            <div key={i} data-panel={i} style={{ width, flex: 'none', containerName: 'ds-side-panel', containerType: 'inline-size', background: 'var(--color-bg-side)' }}>
              {children(w)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

const robin = (w: (text: string) => string) => (
  <DepartmentList label="Departments">
    <DepartmentRow name="Sam" role={w('Product')} avatar={{ look: 'blue', icon: 'terminal' }} working workingLabel="Working" scheduleLabel="Scheduled: Sam" onSchedule={() => {}} skillsLabel="Skills: Sam" onSkills={() => {}} chatLabel="Chat: Sam" onChat={() => {}} />
  </DepartmentList>
);

export const RunsWithHelpers: Story = {
  name: 'Panel: four runs, two helpers each',
  parameters: { docs: { description: { story: 'At 256, 300 and 420 px, then with text 30% longer. The title and picture of the department appear once. From 400 px, "Now" shows for helpers and for a run without helpers.' } } },
  render: () => (
    <Panels>
      {(w) => (
        <>
          {robin(w)}
          <DispatchList label="Tasks dispatched to Sam" items={[...runs(w), { id: 'alone', state: 'working', stateLabel: w('Working'), description: w('Answer the open question'), time: '8 s', now: w('Now: reading the last report') }]} />
        </>
      )}
    </Panels>
  ),
};

export const HelpersBlockCounts: Story = {
  name: 'Panel: helpers block, one, many, ended',
  render: () => (
    <Panels>
      {(w) => (
        <>
          <HelpersBlock label="Helpers of Robin" head={w('Robin: 1 at work')} listLabel="Helpers" items={own(w, 1)} />
          <HelpersBlock label="More helpers of Robin" head={w('Robin: 4 at work')} listLabel="Helpers" items={own(w, 4)} />
          <HelpersBlock label="Ended helpers of Robin" head={w('Robin: finished')} listLabel="Helpers" items={own(w, 2).map((i) => ({ ...i, state: 'done' as const, stateLabel: w('Done') }))} />
        </>
      )}
    </Panels>
  ),
};

export const Trials: Story = {
  name: 'Panel: a scheduled task on trial',
  parameters: { docs: { description: { story: 'Under a department row after its runs, in the Helpers block after the helpers, and alone under the head without a name.' } } },
  render: () => (
    <Panels>
      {(w) => (
        <>
          {robin(w)}
          <DispatchList label="Tasks dispatched to Sam" items={(['running', 'passed', 'failed', 'stopped', 'impossible'] as const).map((end) => trial(w, end))} />
          <HelpersBlock label="Helpers of Robin" head={w('Robin: 2 at work')} listLabel="Helpers" items={[...own(w, 1), trial(w, 'running')]} />
          <HelpersBlock label="Trials" head={w('1 at work')} listLabel="Lines" items={[trial(w, 'running')]} />
        </>
      )}
    </Panels>
  ),
};

export const SheetWithHelpers: Story = {
  name: 'Running work sheet with helpers',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <RunningWorkSheet
      open
      inline
      onClose={() => {}}
      title="Running work"
      backLabel="Back"
      taskHeading="Task"
      task="Fix the images in the long answers."
      nowHeading="Now"
      now="Running the tests."
      facts={[
        { term: 'Who', value: 'Sam' },
        { term: 'State', value: 'Working' },
        { term: 'Helpers', value: <ProcessLineList label="Helpers" showKind="full" items={[...runs(same)[0]!.helpers!, otherHelper(same, 't', 'Translate the answers to English', '15 s')]} /> },
      ]}
    />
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
  name: 'Long title in a narrow panel',
  parameters: { docs: { description: { story: 'The title takes up to two lines, then an ellipsis; the full text is in the line tooltip on hover and focus. Nothing scrolls sideways.' } } },
  render: () => (
    <div style={{ width: 'var(--size-panel-side)', overflow: 'hidden' }}>
      <HelpersBlock
        label="Helpers of Robin"
        head="Robin: 1 at work"
        listLabel="Helpers"
        items={[{ id: 'l1', state: 'working', stateLabel: 'Working', kind: 'reader', kindLabel: 'Reader', description: 'Read the app code for the setting that decides where the side panel scrolls and report what you found there', model: 'Sonnet', time: '2 min' }]}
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

import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Banner } from '../Banner/Banner';
import { FormField } from '../FormField/FormField';
import { TextInput } from '../TextInput/TextInput';
import { ChoiceCards, CreateOrgRun, CreateOrgWizard, WizardConfirmDialog } from './CreateOrgWizard';
import type { CreateOrgWizardProps } from './CreateOrgWizard';

const meta: Meta<typeof CreateOrgWizard> = {
  title: 'Organisms/CreateOrgWizard',
  tags: ['autodocs'],
  component: CreateOrgWizard,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The create-an-org view. A stage bar (a real sequence: numbers in circles, the ring and the weight mark the current one, no colour), a step list, and one step at a time. Choice cards use native radios or checkboxes. Each screen has one primary. The run shows milestones and no progress bar. The Discard and Stop dialogs make the safe action primary and the leaving action quiet, never red.',
      },
    },
  },
  args: {
    title: 'Create a new org',
    backLabel: 'Back',
    onBack: () => undefined,
    stagesLabel: 'Your progress',
    stages: [
      { id: 'ready', label: 'Get ready', duration: 'about 2 min', state: 'done' },
      { id: 'describe', label: 'Describe your company', duration: 'about 5 min', state: 'current' },
      { id: 'build', label: 'Build', duration: 'about 2 min', state: 'upcoming' },
      { id: 'meet', label: 'Meet your chief of staff', state: 'upcoming' },
    ],
    stepsLabel: 'Steps',
    steps: [
      { id: 'lang', label: 'Language', state: 'done', stateWord: 'Done' },
      { id: 'purpose', label: 'Purpose', state: 'current' },
      { id: 'name', label: 'Name', state: 'attention', stateWord: 'Needs attention' },
      { id: 'repos', label: 'Repositories and attribution', state: 'attention', stateWord: 'Needs attention' },
      { id: 'review', label: 'Repositories and attribution review', state: 'done', stateWord: 'Done' },
      { id: 'departments', label: 'Departments', state: 'unvisited' },
      { id: 'summary', label: 'Summary', state: 'unvisited' },
    ],
    stepKey: 'purpose',
    stepTitle: 'Purpose',
    counter: 'Step 2 of 6',
    unlock: 'Unlocks: your chief of staff speaks your language and your way of working.',
    footerBackLabel: 'Back',
    nextLabel: 'Next',
  },
};
export default meta;
type Story = StoryObj<typeof CreateOrgWizard>;

function Purpose(args: CreateOrgWizardProps) {
  const [value, setValue] = useState<string[]>(['company']);
  return (
    <div style={{ height: '100vh' }}>
      <CreateOrgWizard {...args}>
        <ChoiceCards
          legend="What is this org for?"
          help="Pick the one that fits best. You can change it later."
          columns={2}
          options={[
            { id: 'company', title: 'A company', meaning: 'Products, customers and a team of helpers.', suggested: 'Suggested' },
            { id: 'personal', title: 'My own work', meaning: 'Notes, projects and routines, just for you.' },
          ]}
          value={value}
          onChange={setValue}
        />
      </CreateOrgWizard>
    </div>
  );
}

export const ChoiceStep: Story = { render: (args) => <Purpose {...args} /> };

export const FormStep: Story = {
  args: { stepTitle: 'Name', stepKey: 'name', counter: 'Step 3 of 6', notice: <Banner tone="neutral">Your purpose changed, so some questions changed. Check the answers on this step.</Banner> },
  render: (args) => (
    <div style={{ height: '100vh' }}>
      <CreateOrgWizard {...args}>
        <FormField label="What is your company called?" hint="You can change it later.">
          {(control) => <TextInput {...control} defaultValue="Acme" />}
        </FormField>
      </CreateOrgWizard>
    </div>
  ),
};

export const Building: Story = {
  render: () => (
    <CreateOrgRun
      title="Creating Acme"
      phase="Writing your company’s files"
      elapsed="0:42"
      elapsedLabel="Elapsed time 0:42"
      milestonesLabel="What the setup has written so far"
      stopLabel="Stop"
      milestones={[
        { id: 'a', label: 'Org settings written (org.yaml)', done: true, stateWord: 'Done' },
        { id: 'b', label: 'Setup decision recorded', done: true, stateWord: 'Done' },
        { id: 'c', label: 'State file written (company/state.md)', done: false, stateWord: 'Waiting' },
        { id: 'd', label: 'Claude Code settings written (.claude/settings.json)', done: false, stateWord: 'Waiting' },
      ]}
    />
  ),
};

export const DiscardDialog: Story = {
  render: () => <WizardConfirmDialog inline open title="Discard this setup?" message="Your answers are not saved anywhere." keepLabel="Keep editing" leaveLabel="Discard" onKeep={() => undefined} onLeave={() => undefined} />,
};

export const StopDialog: Story = {
  render: () => <WizardConfirmDialog inline open title="Stop creating the org?" message="Files already written stay in /Users/sam/acme. Nothing is deleted." keepLabel="Keep going" leaveLabel="Stop" onKeep={() => undefined} onLeave={() => undefined} />,
};

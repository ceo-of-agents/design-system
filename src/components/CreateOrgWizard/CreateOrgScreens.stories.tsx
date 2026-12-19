import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';
import { FormField } from '../FormField/FormField';
import { TextInput } from '../TextInput/TextInput';
import {
  CreateOrgAsking,
  CreateOrgDone,
  CreateOrgFailed,
  WizardEntryCards,
  WizardFolder,
  WizardGateChanges,
  WizardGates,
  WizardSummary,
} from './CreateOrgScreens';
import { CreateOrgRun, CreateOrgWizard } from './CreateOrgWizard';
import type { CreateOrgWizardProps } from './CreateOrgWizard';

const meta: Meta = {
  title: 'Organisms/CreateOrgWizard screens',
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The wizard screens that have their own layout: Summary, Folder, Approval gates, Entry cards, then Run, Asking, Done and Failed. Each has one primary. Marks are neutral; only the failed cross and the needs-action alert carry a status colour.',
      },
    },
  },
};
export default meta;
type Story = StoryObj;

const base: CreateOrgWizardProps = {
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
    { id: 'purpose', label: 'Purpose', state: 'done', stateWord: 'Done' },
    { id: 'repos', label: 'Repositories and attribution', state: 'done', stateWord: 'Done' },
    { id: 'summary', label: 'Summary', state: 'current' },
    { id: 'folder', label: 'Folder', state: 'unvisited' },
  ],
  stepKey: 'summary',
  stepTitle: 'Check your answers',
  counter: 'Step 12 of 13',
  nextLabel: 'Choose a folder',
  footerBackLabel: 'Back',
};

const frame = (props: Partial<CreateOrgWizardProps>, body: React.ReactNode) => (
  <div style={{ height: '100vh' }}>
    <CreateOrgWizard {...base} {...props}>
      {body}
    </CreateOrgWizard>
  </div>
);

export const Summary: Story = {
  render: () =>
    frame(
      {},
      <WizardSummary
        laterLabel="Later"
        laterNote="Becomes a to-do in your hq."
        sections={[
          {
            id: 'lang',
            title: 'Language and profile',
            editLabel: 'Edit',
            editAriaLabel: 'Edit: Language and profile',
            items: [
              { id: 'chat', question: 'Chat language', answer: 'English' },
              { id: 'profile', question: 'Who you are', answer: 'Founder of a small company' },
            ],
          },
          {
            id: 'name',
            title: 'Name and id',
            editLabel: 'Edit',
            editAriaLabel: 'Edit: Name and id',
            items: [
              { id: 'name', question: 'Name', answer: 'Acme' },
              { id: 'id', question: 'Id', answer: 'acme', code: true },
            ],
          },
          {
            id: 'repos',
            title: 'Repositories and attribution',
            editLabel: 'Edit',
            editAriaLabel: 'Edit: Repositories and attribution',
            items: [
              { id: 'backup', question: 'Online backup', later: true },
              { id: 'repo', question: 'Repository 1', answer: 'acme/website', code: true },
            ],
          },
        ]}
        todos={{
          title: 'To-dos this setup adds: 3',
          levels: [
            { id: 'h', urgencyLabel: 'High', label: 'Set up the online backup', urgency: 'high' },
            { id: 'n', urgencyLabel: 'Normal', label: 'Pick a look for your chief of staff', urgency: 'normal' },
            { id: 'l', urgencyLabel: 'Low', label: 'Add a second department later', urgency: 'low' },
          ],
          emptyText: 'This setup adds no to-dos.',
        }}
      />,
    ),
};

export const SummaryExpress: Story = {
  render: () =>
    frame(
      { stepTitle: 'Your answers', counter: 'Step 5 of 6' },
      <WizardSummary
        intro="Everything else takes a default. Edit any of them now, or leave them: you can change them later by asking your chief of staff."
        laterLabel="Later"
        laterNote="Becomes a to-do in your hq."
        sections={[
          { id: 'name', title: 'Name', editLabel: 'Edit', editAriaLabel: 'Edit: Name', items: [{ id: 'n', question: 'Name', answer: 'Acme' }] },
        ]}
        todos={{ title: 'To-dos this setup adds: 0', levels: [], emptyText: 'This setup adds no to-dos.' }}
      />,
    ),
};

export const FolderEmpty: Story = {
  render: () =>
    frame(
      { stepTitle: 'Where should your company’s folder go?', stepKey: 'folder', counter: 'Step 13 of 13', nextLabel: 'Create org' },
      <WizardFolder
        text="Pick a folder with nothing in it, or make a new one in the dialog. The app puts your company’s files there."
        chooseLabel="Choose folder"
        changeLabel="Change"
      />,
    ),
};

export const FolderChosen: Story = {
  render: () =>
    frame(
      { stepTitle: 'Where should your company’s folder go?', stepKey: 'folder', counter: 'Step 13 of 13', nextLabel: 'Create org' },
      <WizardFolder
        text="Pick a folder with nothing in it, or make a new one in the dialog. The app puts your company’s files there."
        chooseLabel="Choose folder"
        changeLabel="Change"
        pathLabel="Folder"
        path="/Users/sam/acme"
      />,
    ),
};

export const FolderProblem: Story = {
  render: () =>
    frame(
      { stepTitle: 'Where should your company’s folder go?', stepKey: 'folder', counter: 'Step 13 of 13', nextLabel: 'Create org' },
      <WizardFolder
        text="Pick a folder with nothing in it, or make a new one in the dialog. The app puts your company’s files there."
        chooseLabel="Choose folder"
        changeLabel="Change"
        pathLabel="Folder"
        path="/Users/sam/notes"
        error="This folder is not empty. Pick a folder with nothing in it, or create a new one in the dialog."
        entries={['drafts', 'ideas.md', 'plan.md', 'todo.txt', 'archive']}
        moreLabel="+3 more"
      />,
    ),
};

const gateOptions = [
  { value: 'research', label: 'research' },
  { value: 'drafts', label: 'drafts' },
  { value: 'merge', label: 'merge' },
  { value: 'deploy', label: 'deploy' },
  { value: 'make-payment', label: 'make-payment' },
];

// The full path: 13 steps, so the list agrees with the "Step 8 of 13" counter.
const fullSteps = [
  'Language',
  'Purpose',
  'Name and id',
  'Your company',
  'Your role',
  'Departments',
  'Skills',
  'Approval gates',
  'Online backup',
  'Look and feel',
  'Repositories and attribution',
  'Summary',
  'Folder',
];
const gatesSteps = fullSteps.map((label, i) => ({
  id: `s${i + 1}`,
  label,
  state: i < 7 ? ('done' as const) : i === 7 ? ('current' as const) : ('unvisited' as const),
  ...(i < 7 ? { stateWord: 'Done' } : {}),
}));

function Gates({ startMode = 'accept' }: { startMode?: string }) {
  const [mode, setMode] = useState([startMode]);
  const [stricter, setStricter] = useState('');
  const [looser, setLooser] = useState('');
  const [destructive, setDestructive] = useState(['refuse']);
  return frame(
    { stepTitle: 'Approval gates', stepKey: 'gates', counter: 'Step 8 of 13', steps: gatesSteps, nextLabel: 'Next' },
    <WizardGates
      mode={{
        legend: 'Do you want to change who approves what?',
        options: [
          { id: 'accept', title: 'Accept as shown' },
          { id: 'change', title: 'Change some of them' },
        ],
        value: mode,
        onChange: setMode,
      }}
      changes={
        mode[0] === 'change' ? (
          <WizardGateChanges
            stricter={{ label: 'Make something stricter', placeholder: 'Choose an action', options: gateOptions, value: stricter, onChange: setStricter }}
            looser={{ label: 'Make something looser', placeholder: 'Choose an action', options: gateOptions, value: looser, onChange: setLooser }}
          />
        ) : null
      }
      actionHeader="Action"
      meaningHeader="What it means"
      groups={[
        {
          id: 'free',
          title: 'On their own, and they tell you after',
          rows: [
            { id: 'research', action: 'research', meaning: 'Reading and looking things up' },
            { id: 'drafts', action: 'drafts', meaning: 'Writing drafts that nobody else sees' },
          ],
        },
        {
          id: 'notice',
          title: 'They tell you in one line first, without waiting for you',
          rows: [{ id: 'merge', action: 'merge', meaning: 'Accepting a proposed change after review' }],
        },
        {
          id: 'ok',
          title: 'Only with your explicit OK',
          rows: [
            { id: 'deploy', action: 'deploy', meaning: 'Putting a new version live' },
            { id: 'pay', action: 'make-payment', meaning: 'Paying anyone' },
          ],
        },
      ]}
      notice="Your Legal only advises: it never signs, files or pays, whatever this table says."
      destructive={{
        legend: 'What should happen with destructive actions?',
        options: [
          { id: 'refuse', title: 'Always refuse them, so I run them myself in a terminal' },
          { id: 'ask', title: 'Ask me every time, so I can approve one from the chat' },
        ],
        value: destructive,
        onChange: setDestructive,
      }}
    />,
  );
}
export const ApprovalGates: Story = { render: () => <Gates /> };
export const ApprovalGatesChangeSome: Story = { name: 'Approval gates, change some of them', render: () => <Gates startMode="change" /> };

export const EntryCards: Story = {
  render: () =>
    frame(
      { stepTitle: 'Repositories and attribution', stepKey: 'repos', counter: 'Step 11 of 13', nextLabel: 'Next' },
      <WizardEntryCards
        addLabel="Add a repository"
        entries={[1, 2].map((n) => ({
          id: String(n),
          title: `Repository ${n}`,
          removeLabel: 'Remove',
          children: (
            <>
              <FormField label="Address" hint="owner/name">
                {(control) => <TextInput {...control} defaultValue={n === 1 ? 'acme/website' : ''} />}
              </FormField>
              <FormField label="What is it?">{(control) => <TextInput {...control} />}</FormField>
            </>
          ),
        }))}
      />,
    ),
};

const milestones = (done: number) =>
  ['Org settings written (org.yaml)', 'Setup decision recorded', 'State file written (company/state.md)', 'Claude Code settings written (.claude/settings.json)'].map((label, i) => ({
    id: String(i),
    label,
    done: i < done,
    stateWord: i < done ? 'Done' : 'Waiting',
  }));

export const Run: Story = {
  render: () => (
    <CreateOrgRun
      title="Creating Acme"
      phase="Writing your company’s files"
      elapsed="0:42"
      elapsedLabel="Elapsed time 0:42"
      milestonesLabel="What the setup has written so far"
      milestones={milestones(2)}
      stopLabel="Stop"
      detailsLabel="Show details"
      details={<pre className="ds-wizard-code">Writing org.yaml{'\n'}Recording the setup decision</pre>}
    />
  ),
};

function Asking({ yesNo }: { yesNo: boolean }) {
  const [value, setValue] = useState('');
  return (
    <CreateOrgAsking
      title="The setup has a question"
      message={<p>{yesNo ? 'A folder named acme already has a README. Keep it in the new org?' : 'Which name should the first department use?'}</p>}
      yesLabel={yesNo ? 'Yes' : undefined}
      noLabel={yesNo ? 'No' : undefined}
      replyLabel={yesNo ? 'Or reply in your own words' : 'Your reply'}
      replyHint="Enter to send, Shift+Enter for a new line"
      sendLabel="Send"
      value={value}
      onChange={setValue}
    />
  );
}
export const AskingYesNo: Story = { render: () => <Asking yesNo /> };
export const AskingWithStopAndPermissions: Story = {
  render: () => {
    const Demo = () => {
      const [value, setValue] = useState('');
      return (
        <CreateOrgAsking
          title="The setup needs permission"
          message={<p>The setup wants to run a command in your folder.</p>}
          yesLabel="Allow"
          noLabel="Deny"
          replyLabel="Or reply in your own words"
          replyHint="Enter to send, Shift+Enter for a new line"
          sendLabel="Send"
          value={value}
          onChange={setValue}
          stopLabel="Stop setup"
          onStop={() => {}}
          detailsLabel="Show details"
          details={<pre>git init</pre>}
        >
          <Card>
            <p>Run a command: git init</p>
          </Card>
        </CreateOrgAsking>
      );
    };
    return <Demo />;
  },
};
export const AskingStopping: Story = {
  render: () => (
    <CreateOrgAsking
      title="The setup has a question"
      message={<p>Which name should the first department use?</p>}
      replyLabel="Your reply"
      replyHint="Enter to send, Shift+Enter for a new line"
      sendLabel="Send"
      value=""
      onChange={() => {}}
      stopLabel="Stop setup"
      stopBusy
      onStop={() => {}}
    />
  ),
};
export const AskingOpen: Story = { render: () => <Asking yesNo={false} /> };

const skills = {
  title: 'Bring your skills',
  hint: 'Optional: you can skip this. Bring in skills you already have. Nothing is connected until you choose.',
  importFolderLabel: 'Import from a folder…',
  importLinkLabel: 'Import from a link…',
  accountLine: '4 skills on your account are not connected to this org yet.',
  connectLabel: 'Connect…',
};

export const Done: Story = {
  render: () => (
    <CreateOrgDone
      title="Acme is ready"
      checklistLabel="What was set up"
      items={[
        { id: 'hq', tone: 'done', stateWord: 'Done', text: 'hq created in /Users/sam/acme' },
        { id: 'addon', tone: 'done', stateWord: 'Done', text: 'Add-on installed for this folder' },
        { id: 'commit', tone: 'done', stateWord: 'Done', text: 'First version saved (a1b2c3d)' },
        { id: 'todos', tone: 'done', stateWord: 'Done', text: 'To-dos added to your hq: 3' },
      ]}
      skills={skills}
      openLabel="Open your chief of staff"
      openLoadingLabel="Opening…"
      detailsLabel="Show details"
      details="Setup finished. Your chief of staff is ready."
    />
  ),
};

export const DoneWithoutSkills: Story = {
  render: () => (
    <CreateOrgDone
      title="Acme is ready"
      checklistLabel="What was set up"
      items={[{ id: 'hq', tone: 'done', stateWord: 'Done', text: 'hq created in /Users/sam/acme' }]}
      openLabel="Open your chief of staff"
      detailsLabel="Show details"
      details={
        <div>
          <p>Setup finished.</p>
          <ul>
            <li>Your chief of staff is ready.</li>
          </ul>
        </div>
      }
    />
  ),
};

export const DoneNeedsAction: Story = {
  render: () => (
    <CreateOrgDone
      title="Acme is ready"
      checklistLabel="What was set up"
      items={[
        { id: 'hq', tone: 'done', stateWord: 'Done', text: 'hq created in /Users/sam/acme' },
        { id: 'addon', tone: 'action', stateWord: 'Needs your action', text: 'Add-on not installed. To install it later, run:', command: 'claude plugin install ceo-of-agents@ceo-of-agents --scope project' },
        { id: 'commit', tone: 'action', stateWord: 'Needs your action', text: 'First version not saved yet' },
        { id: 'todos', tone: 'done', stateWord: 'Done', text: 'To-dos added to your hq: 0' },
      ]}
      skills={skills}
      openLabel="Open your chief of staff"
      openError="The org could not be added to the app. Its folder is /Users/sam/acme."
      detailsLabel="Show details"
    />
  ),
};

export const DoneOpening: Story = {
  render: () => (
    <CreateOrgDone
      title="Acme is ready"
      checklistLabel="What was set up"
      items={[{ id: 'hq', tone: 'done', stateWord: 'Done', text: 'hq created in /Users/sam/acme' }]}
      skills={skills}
      openLabel="Open your chief of staff"
      openLoadingLabel="Opening…"
      opening
      detailsLabel="Show details"
    />
  ),
};

export const Failed: Story = {
  render: () => (
    <CreateOrgFailed
      bannerText="The setup stopped before it finished."
      title="The org was not created"
      message={'Error: EACCES: permission denied, open \'/Users/sam/acme/org.yaml\''}
      keptLine="Your answers are kept until you close this window."
      answersPath="/Users/sam/acme/.setup/answers.json"
      runLine="To run it yourself in Terminal: open /Users/sam/acme, then run:"
      command="npx ceo-of-agents init --answers .setup/answers.json"
      retryLabel="Try again"
      backLabel="Back to summary"
      detailsLabel="Show details"
      details="Writing org.yaml"
    />
  ),
};

export const CreatedWithProblems: Story = {
  render: () => (
    <CreateOrgFailed
      bannerText="Some files could not be written."
      title="Created with problems"
      message="The first version could not be saved: git is not installed."
      keptLine="Your answers are kept until you close this window."
      backLabel="Back to summary"
      detailsLabel="Show details"
    />
  ),
};

export const GatesWithError: Story = {
  name: 'Approval gates with an error',
  render: () => (
    <WizardGates
      mode={{ legend: 'Do you want to change who approves what?', options: [{ id: 'accept', title: 'Accept as shown' }, { id: 'change', title: 'Change some of them' }], value: [], onChange: () => undefined }}
      error="Choose whether to accept the gates or change some of them."
      actionHeader="Action"
      meaningHeader="What it means"
      groups={[{ id: 'ok', title: 'Only with your explicit OK', rows: [{ id: 'deploy', action: 'deploy', meaning: 'Putting a new version live' }] }]}
    />
  ),
};

export const SummaryWithHeadingAndError: Story = {
  name: 'Summary with a group heading and an error',
  render: () => (
    <WizardSummary
      heading="Your answers"
      error="Two answers need attention. Edit them before you continue."
      laterLabel="Later"
      laterNote="Becomes a to-do in your hq."
      sections={[{ id: 'name', title: 'Name and id', editLabel: 'Edit', editAriaLabel: 'Edit: Name and id', items: [{ id: 'n', question: 'Name', answer: 'Acme' }] }]}
    />
  ),
};

export const SummaryOneEditForTheGroup: Story = {
  name: 'Summary with one Edit for the group',
  render: () => (
    <WizardSummary
      heading="Your answers"
      headingAction={<Button variant="ghost" size="sm" aria-label="Edit: Your answers">Edit</Button>}
      laterLabel="Later"
      laterNote="Becomes a to-do in your hq."
      sections={[{ id: 'name', title: 'Name and id', items: [{ id: 'n', question: 'Name', answer: 'Acme' }] }]}
    />
  ),
};

function GatePerRow() {
  const [values, setValues] = useState<Record<string, string>>({});
  return (
    <WizardGateChanges
      gates={[
        { id: 'merge', currentTier: 'notice', options: [{ value: 'ok', label: 'Only with your explicit OK' }, { value: 'free', label: 'On their own' }] },
        { id: 'deploy', currentTier: 'ok', options: [{ value: 'notice', label: 'Tell me in one line first' }] },
        { id: 'research', currentTier: 'free', options: [{ value: 'notice', label: 'Tell me in one line first' }, { value: 'ok', label: 'Only with your explicit OK' }] },
      ]}
      values={values}
      onGateChange={(id, value) => setValues((current) => ({ ...current, [id]: value }))}
      gatePlaceholder="Keep as is"
    />
  );
}
export const GateChangesPerGate: Story = { name: 'Gate changes, one row per gate', render: () => <div style={{ padding: 24 }}><GatePerRow /></div> };

export const FailedWrappedTitle: Story = {
  name: 'Failed, long title wraps',
  render: () => (
    <div style={{ width: 360 }}>
      <CreateOrgFailed
        bannerText="The setup stopped before it finished."
        title="The org was not created because the folder could not be written"
        message="Error: EACCES"
        keptLine="Your answers are kept until you close this window."
        backLabel="Back to summary"
        detailsLabel="Show details"
      />
    </div>
  ),
};

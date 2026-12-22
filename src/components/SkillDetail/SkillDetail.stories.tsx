import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Avatar } from '../Avatar/Avatar';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { MarkdownBody } from '../MarkdownBody/MarkdownBody';
import { SkillCheck, SkillContent, SkillDetail, SkillEditor, SkillFacts, SkillFiles, SkillNeedsTools, SkillSection, SkillSuggestions } from './SkillDetail';
import type { SkillEditorProps } from './SkillDetail';
import type { FileTreeNode } from '../Tree/Tree';

const meta: Meta<typeof SkillDetail> = {
  title: 'Organisms/Skill detail',
  tags: ['autodocs'],
  component: SkillDetail,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The detail of one skill, an `<article>` with sections as `<h2>`: the name, chips in words, the description, quiet actions and one primary per state (Connect when it is clean, Run check when a check blocks it). The Check section, the Needs tools plates, Content, Files and the editor are parts of it. Nothing here runs a skill.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof SkillDetail>;

const files: FileTreeNode[] = [
  { id: 'skill', name: 'SKILL.md', selected: true },
  { id: 'scripts', name: 'scripts', folder: true, open: true, children: [{ id: 'run', name: 'run-report.sh', script: true }] },
];

const about = [
  { id: 'loc', label: 'Location', value: '~/.claude/skills/weekly-report', code: true },
  { id: 'acct', label: 'In your account', value: 'Yes' },
  { id: 'upd', label: 'Last updated', value: '12 Dec 2026' },
  { id: 'size', label: 'Size', value: '4.2 KB' },
  { id: 'tok', label: 'Tokens', value: 'About 1,050 tokens when assigned (estimate: characters / 4)' },
  { id: 'fp', label: 'Content fingerprint', value: 'a41c9e07', code: true },
];

function Detail() {
  const [asText, setAsText] = useState(false);
  const [open, setOpen] = useState(files);
  return (
    <SkillDetail
      title="Weekly report"
      chips={[{ label: 'Personal area' }, { label: 'Checked 10 Dec', icon: 'check' }]}
      description="Writes the weekly summary from the week's finished work."
      actions={
        <>
          <Button variant="primary">Connect…</Button>
          <Button variant="quiet">Edit</Button>
          <Button variant="quiet">Show in Finder</Button>
        </>
      }
    >
      <SkillSection title="When it is used">
        <p>At the end of the week, or when asked for a summary of what was finished.</p>
      </SkillSection>
      <SkillSection title="Connected to">
        <p>Not connected anywhere yet.</p>
      </SkillSection>
      <SkillSection title="Content">
        <SkillContent
          toggleLabel="Show as text"
          asText={asText}
          onToggle={() => setAsText((v) => !v)}
          headerLabel="Header of SKILL.md"
          header={[{ id: 'n', label: 'name', value: 'weekly-report' }, { id: 'd', label: 'description', value: 'Writes the weekly summary.' }]}
          note="Only the first part of this skill is shown."
        >
          {asText ? '# Weekly report\n\nSummarize the finished work.' : <MarkdownBody><p>Summarize the finished work, grouped by team.</p><p>Keep each section to a few lines.</p><p>End with the open risks.</p></MarkdownBody>}
        </SkillContent>
      </SkillSection>
      <SkillSection title="Files">
        <SkillFiles label="Files" scriptLabel="Script" nodes={open} onToggle={(id) => setOpen((n) => n.map((x) => (x.id === id ? { ...x, open: !x.open } : x)))}>
          <p>Choose a file to read it. Nothing is ever run.</p>
        </SkillFiles>
      </SkillSection>
      <SkillSection title="About">
        <SkillFacts label="About this skill" facts={about} />
      </SkillSection>
    </SkillDetail>
  );
}

export const Clean: Story = { name: 'Detail, clean', render: () => <Detail /> };

export const Blocked: Story = {
  name: 'Detail, blocked by a check',
  render: () => (
    <SkillDetail
      title="Deploy notes"
      chips={[{ label: 'This computer' }, { label: 'Check found problems', tone: 'danger', icon: 'alert' }, { label: 'Same name as a skill in Personal area' }]}
      description="Posts deploy notes to the team."
      actions={<Button variant="quiet">Check first</Button>}
    >
      <SkillSection title="Problems">
        <Banner tone="warning" actionLabel="Ask the chief of staff to fix">
          The check found two problems.
        </Banner>
      </SkillSection>
      <SkillSection title="Needs tools">
        <SkillNeedsTools
          needs={[
            { id: 'a', text: 'This skill needs Bash, which Research in Acme does not have. It will stop at the step that uses it.', actionLabel: 'Ask for these tools' },
            { id: 'b', text: 'This skill needs Web search, which Legal in Acme does not have. It will stop at the step that uses it.', actionLabel: 'Ask for these tools' },
          ]}
        />
      </SkillSection>
      <SkillSection title="Check">
        <SkillCheck
          foundHeading="What the check found out"
          found="The skill reads files in the project and posts a message."
          findingsHeading="Findings"
          findings={['It runs a shell command that deletes files.', 'It sends text to an outside address.']}
          reads="The check reads the skill with your account. It does not run it."
          runLabel="Run check again"
          primary
          allowLabel="Allow anyway"
        />
      </SkillSection>
    </SkillDetail>
  ),
};

export const CheckRunning: Story = {
  name: 'Check, running',
  render: () => (
    <SkillDetail title="Deploy notes" chips={[{ label: 'Checking' }]} actions={<Button variant="quiet">Check first</Button>}>
      <SkillSection title="Check">
        <SkillCheck runningText="Checking. Reading the skill. This can take a minute. It is not run." runLabel="Run check" running />
      </SkillSection>
    </SkillDetail>
  ),
};

export const CheckError: Story = {
  name: 'Check, error',
  render: () => (
    <SkillDetail title="Deploy notes" chips={[{ label: 'Needs a check', tone: 'warning', icon: 'alert' }]}>
      <SkillSection title="Check">
        <SkillCheck error="The check could not read the skill. Try again." reads="The check reads the skill with your account. It does not run it." runLabel="Run check" primary />
      </SkillSection>
    </SkillDetail>
  ),
};

export const SuggestedFor: Story = {
  name: 'Suggested for',
  render: () => (
    <SkillDetail title="Weekly report">
      <SkillSection title="Suggested for">
        <SkillSuggestions
          label="Suggested for"
          suggestions={[
            { id: 'design', avatar: <Avatar kind="department" size={24} name="Design" decorative />, title: 'Design in Harbor Studio', reason: 'It writes copy that needs a visual check.', actionLabel: 'Connect', actionAriaLabel: 'Connect Weekly report to Design in Harbor Studio', busy: true },
            { id: 'eng', avatar: <Avatar kind="department" size={24} name="Engineering" decorative />, title: 'Engineering in Harbor Studio', reason: 'It already reads the same reports.', actionLabel: 'Connect', actionAriaLabel: 'Connect Weekly report to Engineering in Harbor Studio' },
          ]}
        />
      </SkillSection>
    </SkillDetail>
  ),
};

const editor: SkillEditorProps = {
  title: 'Edit Weekly report',
  backLabel: 'Back to the skill',
  filesLabel: 'Files',
  files: [{ path: 'SKILL.md', selected: true, changed: true }, { path: 'scripts/run-report.sh' }],
  notSavedLabel: 'Not saved',
  chooseText: 'Choose a file to edit.',
  textLabel: 'Text of SKILL.md',
  value: '---\nname: weekly-report\ndescription: Writes the weekly summary.\n---\n\nSummarize the finished work.',
  saveLabel: 'Save',
  checksHeading: 'Checks',
  checks: ['No problems found in the header.'],
  accountHeading: 'For your account',
  accountChecks: ['Meets the account rules.'],
  accountNote: 'These rules apply when you add the skill to your account. It works in orgs as it is.',
};

export const Editor: Story = { name: 'Editor', render: () => <div style={{ height: '100vh' }}><SkillEditor {...editor} /></div> };
export const EditorLeaving: Story = {
  name: 'Editor, leaving with changes',
  render: () => <SkillEditor {...editor} leave={{ text: 'You have changes that are not saved.', keepLabel: 'Keep editing', leaveLabel: 'Leave without saving' }} disk={{ text: 'This file changed on disk since you opened it.', reloadLabel: 'Reload' }} />,
};
export const EditorBackHidden: Story = {
  name: 'Editor, own back button hidden',
  render: () => <SkillEditor {...editor} hideBackButton />,
};
export const EditorNoFile: Story = { name: 'Editor, no file chosen', render: () => <SkillEditor {...editor} files={[{ path: 'SKILL.md' }]} /> };
export const EditorErrorAndHiddenChecks: Story = {
  name: 'Editor, save error and hidden account checks',
  render: () => <SkillEditor {...editor} error="Could not save the file. Check that the folder is writable." accountChecksHidden />,
};

const longSource = [
  '# Weekly report',
  '',
  '    npx example-sync --source https://example.com/workspaces/harbor-studio/reports/weekly --output ./build/reports/weekly-summary.md --include-drafts --verbose',
  '',
  'https://example.com/workspaces/harbor-studio/reports/weekly/2026/summary/attachments/0f9c2a7b4e1d8c6a5b3f9e2d1c0a8b7f6e5d4c3b2a1908f7e6d5c4b3a2918f7e6d5c4b3a291807f6e5d4c3b2a1',
].join('\n');

export const AsTextLongLines: Story = {
  name: 'Shown as text: long command and unbroken URL',
  render: () => (
    <SkillDetail title="Weekly report" chips={[]} description="Writes the weekly summary.">
      <SkillSection title="Content">
        <SkillContent toggleLabel="Show as text" asText headerLabel="Header of SKILL.md">
          {longSource}
        </SkillContent>
      </SkillSection>
    </SkillDetail>
  ),
};

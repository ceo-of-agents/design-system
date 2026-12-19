import type { Meta, StoryObj } from '@storybook/react';
import { Avatar } from '../Avatar/Avatar';
import { RoleSkillsPanel } from './RoleSkillsPanel';
import type { RoleSkillsPanelProps } from './RoleSkillsPanel';

const meta: Meta<typeof RoleSkillsPanel> = {
  title: 'Organisms/Role skills panel',
  tags: ['autodocs'],
  component: RoleSkillsPanel,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The skills of one role, opened from a department row, a count label on the org chart or a node menu. How the role uses skills, the assigned list with its token estimate, and the skills it could add. Every button is quiet: the dialog has no primary.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof RoleSkillsPanel>;

const base: RoleSkillsPanelProps = {
  open: true,
  inline: true,
  onClose: () => undefined,
  title: 'Skills: Research',
  closeLabel: 'Close',
  modeLabel: 'How Research uses skills',
  modes: [
    { value: 'assigned-plus', label: 'Assigned, plus others when useful', hint: 'Research may also use other skills when they help.' },
    { value: 'assigned', label: 'Only assigned', hint: 'Research uses only the skills listed here.' },
  ],
  mode: 'assigned-plus',
  listLabel: 'Skills',
  countText: '2 of 20',
  skills: [
    { id: 'a', name: 'Weekly report', source: 'This org’s own', tokens: 'about 1,050 tokens', disconnectLabel: 'Disconnect Weekly report' },
    { id: 'b', name: 'Source notes', source: 'Not found', tokens: 'about 400 tokens', disconnectLabel: 'Disconnect Source notes' },
  ],
  totalText: 'Assigned skills add about 1,450 tokens to every chat with Research (estimate).',
  addHeading: 'Add skill',
  searchLabel: 'Search skills to add',
  candidates: [
    { id: 'c', name: 'Meeting brief', source: 'Personal area', actionLabel: 'Connect' },
    { id: 'd', name: 'Deploy notes', source: 'This computer', actionLabel: 'Check first' },
    { id: 'e', name: 'Budget table', source: 'Plugin: Finance tools', actionLabel: 'See problem' },
  ],
  closeButtonLabel: 'Close',
};

export const Default: Story = { render: () => <RoleSkillsPanel {...base} /> };
export const Empty: Story = {
  render: () => <RoleSkillsPanel {...base} countText="0 of 20" skills={[]} emptyText="No skills assigned yet." totalText={undefined} candidates={[]} addEmptyText="No skill matches. Try other words." />,
};
export const HeavyAndFull: Story = {
  name: 'Heavy and full',
  render: () => (
    <RoleSkillsPanel
      {...base}
      countText="20 of 20"
      heavyText="These skills are heavy. Every chat with Research starts with about 21,000 tokens of them."
      candidates={[{ id: 'c', name: 'Meeting brief', source: 'Personal area', actionLabel: 'Connect', blockedText: 'Full: disconnect one first.' }]}
    />
  ),
};
export const Drift: Story = {
  name: 'Out of step with the agent file',
  render: () => <RoleSkillsPanel {...base} drift={{ text: 'Out of step with the agent file. The list here and the agent file name different skills.', actionLabel: 'Ask the chief of staff' }} />,
};
export const NoSkillTool: Story = {
  name: 'Agent file has no Skill tool',
  render: () => <RoleSkillsPanel {...base} askLabel="Ask the chief of staff" />,
};
export const ClosedOrg: Story = {
  name: 'Closed org',
  render: () => <RoleSkillsPanel {...base} closedNote="This org is closed, so nothing can be changed." />,
};
export const Slots: Story = {
  name: 'Avatar, drift actions, clash, large skill, error and note',
  render: () => (
    <RoleSkillsPanel
      {...base}
      titleAvatar={<Avatar kind="department" size={20} name="Research" decorative />}
      drift={{ heading: 'Out of step with the agent file', text: 'The list here and the agent file name different skills.', actionLabel: 'Use the list here', secondaryLabel: 'Use the agent file' }}
      clash={{ text: 'This org already has a skill called Meeting brief.', where: 'In Design, Harbor Studio', useLabel: 'Use the org’s skill', copyLabel: 'Copy as Meeting brief 2' }}
      large={{ text: 'Meeting brief is large: about 9,000 tokens in every chat.', actionLabel: 'Connect anyway', cancelLabel: 'Cancel' }}
      error="Could not connect Meeting brief. Try again."
      footerNote="Changes apply to new chats."
    />
  ),
};

export const ModeDisabledAndNote: Story = {
  name: 'Disabled mode with a note',
  render: () => (
    <RoleSkillsPanel
      {...base}
      modes={base.modes.map((mode, index) => (index === 0 ? { ...mode, disabled: true, note: 'Needs the Skill tool.' } : mode))}
    />
  ),
};

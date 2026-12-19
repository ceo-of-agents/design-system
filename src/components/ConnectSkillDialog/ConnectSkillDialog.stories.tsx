import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import type { TriStateOrg } from '../Tree/Tree';
import { ConnectSkillDialog } from './ConnectSkillDialog';
import type { ConnectSkillDialogProps } from './ConnectSkillDialog';

const meta: Meta<typeof ConnectSkillDialog> = {
  title: 'Organisms/Connect skill dialog',
  tags: ['autodocs'],
  component: ConnectSkillDialog,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Choose who gets a skill. Each org gets its own copy. The list is a tri-state tree (one tab stop, arrow keys, Space toggles); states are also said in words at the end of each row. Apply is the one primary and stays disabled until something changes.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof ConnectSkillDialog>;

const orgs: TriStateOrg[] = [
  {
    id: 'acme', name: 'Acme', checked: 'mixed', open: true, roles: [
      { id: 'research', name: 'Research', checked: true, avatar: { look: 'blue', icon: 'search' }, notes: [{ text: 'Connected' }] },
      { id: 'eng', name: 'Engineering', checked: false, avatar: { look: 'moss', icon: 'terminal' }, notes: [{ text: 'Copies it into Acme' }] },
      { id: 'legal', name: 'Legal', checked: false, disabled: true, avatar: { look: 'plum' }, notes: [{ text: 'Needs tools', tone: 'warning' }] },
      { id: 'ops', name: 'Operations', checked: false, disabled: true, avatar: { look: 'steel' }, notes: [{ text: 'Full (32 of 32)' }] },
    ],
  },
  { id: 'north', name: 'Northwind', checked: false, open: false, notes: [{ text: 'Has an adapted copy', tone: 'outline' }], roles: [{ id: 'design', name: 'Design', checked: false }] },
  { id: 'old', name: 'Harbor Studio', checked: false, disabled: true, open: false, notes: [{ text: 'Closed org' }], roles: [{ id: 'r', name: 'Research', checked: false }] },
];

const base: ConnectSkillDialogProps = {
  open: true,
  inline: true,
  onClose: () => undefined,
  title: 'Connect Weekly report',
  closeLabel: 'Close',
  intro: 'Choose who gets this skill. Each org gets its own copy, which it can adapt.',
  searchLabel: 'Find an org or role',
  tree: { label: 'Orgs and roles', orgs, disclosureLabel: (name) => `Roles in ${name}` },
  summary: 'No changes yet',
  cancelLabel: 'Cancel',
  applyLabel: 'Apply',
  applyDisabled: true,
};

function Demo(args: ConnectSkillDialogProps) {
  const [state, setState] = useState(args.tree.orgs);
  const flip = (id: string, orgId?: string) =>
    setState((list) =>
      list.map((org) => {
        if (orgId && org.id === orgId) {
          const roles = org.roles.map((r) => (r.id === id ? { ...r, checked: !r.checked } : r));
          const on = roles.filter((r) => r.checked).length;
          return { ...org, roles, checked: on === 0 ? false : on === roles.length ? true : ('mixed' as const) };
        }
        return org;
      }),
    );
  return <ConnectSkillDialog {...args} tree={{ ...args.tree, orgs: state, onToggle: flip, onOpenChange: (id, open) => setState((l) => l.map((o) => (o.id === id ? { ...o, open } : o))) }} />;
}

export const Default: Story = { render: () => <Demo {...base} /> };
export const WithChanges: Story = { name: 'With changes', render: () => <Demo {...base} summary="Connect to Engineering, disconnect from Research" applyDisabled={false} /> };
export const NameClash: Story = {
  name: 'Name clash',
  render: () => (
    <Demo
      {...base}
      applyDisabled={false}
      summary="Connect to Engineering, disconnect from nothing"
      clashes={[{ id: 'c', text: 'Northwind already has a skill called Weekly report.', useLabel: 'Use the org’s skill', copyLabel: 'Copy as Weekly report 2' }]}
    />
  ),
};
export const ClashFailureNote: Story = {
  name: 'Clash with name field, failure and note',
  render: () => (
    <Demo
      {...base}
      applyDisabled={false}
      summary="Connect to Engineering, disconnect from nothing"
      clashes={[{ id: 'c', text: 'Northwind already has a skill called Weekly report.', where: 'In Design, Harbor Studio', useLabel: 'Use the org’s skill', copyLabel: 'Copy under this name', name: { label: 'Name of the copy', value: 'Weekly report', error: 'Pick a name that is not taken.', onChange: () => undefined } }]}
      failures={[{ id: 'f', text: 'Engineering could not be reached, so nothing changed there.', actionLabel: 'Try again' }]}
      note="Changes apply when you press Apply."
    />
  ),
};
export const Applying: Story = { render: () => <Demo {...base} applyDisabled={false} applying summary="Connect to Engineering, disconnect from nothing" /> };
export const NoOrg: Story = { name: 'No org', render: () => <ConnectSkillDialog {...base} empty={{ text: 'Create an org first to connect skills.', actionLabel: 'Create an org' }} /> };
export const LargeCopy: Story = {
  name: 'Large copy confirm',
  render: () => <Demo {...base} applyDisabled={false} summary="Connect to Engineering, disconnect from nothing" large={{ text: 'Weekly report is large: each org gets a copy of about 9,000 tokens.', actionLabel: 'Connect anyway', cancelLabel: 'Cancel' }} />,
};

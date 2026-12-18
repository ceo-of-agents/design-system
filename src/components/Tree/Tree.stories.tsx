import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { FileTree, TriStateTree } from './Tree';
import type { FileTreeNode, TriStateOrg } from './Tree';

const meta: Meta<typeof FileTree> = {
  title: 'Molecules/Tree row',
  tags: ['autodocs'],
  component: FileTree,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'One row structure for two trees in the Skills area. The file tree is a `role="tree"` of button rows in the tab order: Enter or Space opens a folder or selects a file. The tri-state tree is the Connect dialog\'s list: one tab stop, roving focus, `aria-checked` true, false or mixed, with the state also said in words at the end of the row. The row is the control: there is no native checkbox in it.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof FileTree>;

const files: FileTreeNode[] = [
  { id: 'skill', name: 'SKILL.md', selected: true },
  { id: 'scripts', name: 'scripts', folder: true, open: true, children: [{ id: 'run', name: 'run-report.sh', script: true }, { id: 'fmt', name: 'format.md' }] },
  { id: 'refs', name: 'references', folder: true, open: false, children: [{ id: 'style', name: 'style-guide.md' }] },
];

function toggle(nodes: FileTreeNode[], id: string): FileTreeNode[] {
  return nodes.map((n) => (n.id === id ? { ...n, open: !n.open } : { ...n, children: n.children ? toggle(n.children, id) : undefined }));
}
function select(nodes: FileTreeNode[], id: string): FileTreeNode[] {
  return nodes.map((n) => ({ ...n, selected: n.folder ? undefined : n.id === id, children: n.children ? select(n.children, id) : undefined }));
}

function Files() {
  const [nodes, setNodes] = useState(files);
  return <div style={{ width: '20rem' }}><FileTree label="Files" scriptLabel="Script" nodes={nodes} onToggle={(id) => setNodes((n) => toggle(n, id))} onSelect={(id) => setNodes((n) => select(n, id))} /></div>;
}

export const Files_: Story = { name: 'File tree', render: () => <Files /> };

const longFiles: FileTreeNode[] = [
  { id: 'scripts', name: 'scripts', folder: true, open: true, children: [{ id: 'long', name: 'generate-the-weekly-summary-report-for-every-department.sh', script: true }, { id: 'run', name: 'run-report.sh', script: true }] },
];

/** A script row with a long name: the name ends in an ellipsis, the full name is in the Tooltip, the Script Chip stays whole. */
export const LongName: Story = {
  name: 'File tree, long script name',
  render: () => <div style={{ width: '14rem' }}><FileTree label="Files" scriptLabel="Script" nodes={longFiles} /></div>,
};

const orgs: TriStateOrg[] = [
  {
    id: 'acme',
    name: 'Acme',
    checked: 'mixed',
    open: true,
    roles: [
      { id: 'research', name: 'Research', checked: true, avatar: { look: 'blue', icon: 'search' }, notes: [{ text: 'Connected' }] },
      { id: 'eng', name: 'Engineering', checked: false, avatar: { look: 'moss', icon: 'terminal' }, notes: [{ text: 'Copies it into Acme' }] },
      { id: 'legal', name: 'Legal', checked: false, disabled: true, avatar: { look: 'plum' }, notes: [{ text: 'Needs tools', tone: 'warning' }] },
      { id: 'ops', name: 'Operations', checked: false, disabled: true, avatar: { look: 'steel' }, notes: [{ text: 'Full (32 of 32)' }] },
    ],
  },
  { id: 'north', name: 'Northwind', checked: false, open: false, notes: [{ text: 'Has its own copy', tone: 'outline' }], roles: [{ id: 'design', name: 'Design', checked: false }] },
  { id: 'old', name: 'Harbor Studio', checked: false, disabled: true, open: false, notes: [{ text: 'Closed org' }], roles: [{ id: 'r', name: 'Research', checked: false }] },
];

function Tri() {
  const [state, setState] = useState(orgs);
  const flip = (id: string, orgId?: string) =>
    setState((list) =>
      list.map((org) => {
        if (orgId && org.id === orgId) {
          const roles = org.roles.map((r) => (r.id === id ? { ...r, checked: !r.checked } : r));
          const on = roles.filter((r) => r.checked).length;
          return { ...org, roles, checked: on === 0 ? false : on === roles.length ? true : ('mixed' as const) };
        }
        if (!orgId && org.id === id) {
          const next = org.checked !== true;
          return { ...org, checked: next, roles: org.roles.map((r) => (r.disabled ? r : { ...r, checked: next })) };
        }
        return org;
      }),
    );
  const open = (id: string, value: boolean) => setState((list) => list.map((o) => (o.id === id ? { ...o, open: value } : o)));
  return (
    <div style={{ width: '34rem' }}>
      <TriStateTree label="Orgs and roles" orgs={state} disclosureLabel={(name) => `Roles in ${name}`} onToggle={flip} onOpenChange={open} />
    </div>
  );
}

export const TriState_: Story = { name: 'Tri-state tree (Connect dialog)', render: () => <Tri /> };

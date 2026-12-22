import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { StateGrid } from '../_internal/controls-story-kit';
import { DepartmentList, DepartmentRow } from './DepartmentRow';
import type { DepartmentRowProps } from './DepartmentRow';

const meta: Meta<typeof DepartmentRow> = {
  title: 'Molecules/Department row',
  tags: ['autodocs'],
  component: DepartmentRow,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'One department in a `DepartmentList` (`ul` of `li`): a 28 px department avatar, "Name (Role)" with the role muted, and a breathing teal Dot at the right edge while an agent works. On hover, and while focus is inside the row, a skills icon button and a quiet "Chat" button appear on a soft plate over the end of the row, so the name never truncates at rest. The row is not a tab stop; its buttons are. The full "Name (Role)" appears in a tooltip only while the text is truncated.',
      },
    },
  },
  args: {
    name: 'Sam',
    role: 'Engineering',
    avatar: { look: 'blue', icon: 'terminal' },
    skillsLabel: "Sam's skills",
    onSkills: () => {},
    chatLabel: 'Chat',
    onChat: () => {},
  },
  decorators: [
    (Story) => (
      <DepartmentList label="Departments" style={{ width: 'var(--size-popover)' }}>
        <Story />
      </DepartmentList>
    ),
  ],
};
export default meta;
type Story = StoryObj<typeof DepartmentRow>;

export const Playground: Story = {};

const base: Partial<DepartmentRowProps> = {
  avatar: { look: 'blue', icon: 'terminal' },
  skillsLabel: "Sam's skills",
  onSkills: () => {},
  chatLabel: 'Chat',
  onChat: () => {},
  workingLabel: 'Working',
};

const rows: Array<{ label: string; props: Partial<DepartmentRowProps> }> = [
  { label: 'Default (name only)', props: {} },
  { label: 'Working (Dot)', props: { working: true } },
  { label: 'Hover (actions)', props: { className: 'is-hover' } },
  { label: 'Hover, working', props: { className: 'is-hover', working: true } },
  { label: 'Focus within', props: { className: 'is-focus' } },
  { label: 'Truncated name', props: { name: 'Quinn the very long department name', role: 'Customer Operations', avatar: { look: 'plum', icon: 'chat' } } },
  { label: 'Disabled', props: { disabled: true } },
];

function Grid() {
  return (
    <StateGrid
      states={['row'] as const}
      rows={rows.map(({ label, props }) => ({
        label,
        render: () => (
          <DepartmentList label={label} style={{ width: 'var(--size-popover)' }}>
            <DepartmentRow name="Sam" role="Engineering" {...base} {...props} />
          </DepartmentList>
        ),
      }))}
    />
  );
}

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

export const ListStory: Story = {
  name: 'List',
  decorators: [],
  render: () => (
    <DepartmentList label="Departments" style={{ width: 'var(--size-popover)' }}>
      <DepartmentRow name="Sam" role="Engineering" {...base} working />
      <DepartmentRow name="Riley" role="Design" {...base} avatar={{ look: 'pink', icon: 'image' }} skillsLabel="Riley's skills" />
      <DepartmentRow name="Jordan" role="Finance" {...base} avatar={{ look: 'moss' }} skillsLabel="Jordan's skills" />
    </DepartmentList>
  ),
};

export const LookButton: Story = {
  name: 'Avatar opens the look',
  parameters: { docs: { description: { story: 'With `onLookClick` the avatar is a button named "Change look: {name}". It does not click the row.' } } },
  decorators: [],
  render: () => (
    <DepartmentList label="Departments" style={{ width: 'var(--size-popover)' }}>
      <DepartmentRow name="Sam" role="Engineering" {...base} onLookClick={() => undefined} />
    </DepartmentList>
  ),
};

const motionNames = ['Sam', 'Riley', 'Jordan', 'Casey'];
function MotionList() {
  const [names, setNames] = useState(motionNames.slice(0, 3));
  const [working, setWorking] = useState('Sam');
  const [notice, setNotice] = useState(false);
  const missing = motionNames.find((n) => !names.includes(n));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-12)', width: 'var(--size-popover)' }}>
      <div style={{ display: 'flex', gap: 'var(--space-8)', flexWrap: 'wrap' }}>
        <Button size="sm" disabled={!missing} onClick={() => missing && setNames([...names, missing])}>Add a row</Button>
        <Button size="sm" disabled={names.length === 0} onClick={() => setNames(names.slice(0, -1))}>Remove the last</Button>
        <Button size="sm" disabled={names.length < 3} onClick={() => setNames(names.filter((_, i) => i !== 1))}>Remove the second</Button>
        <Button size="sm" onClick={() => setNotice(!notice)}>Toggle content above</Button>
        <Button size="sm" onClick={() => setNames([...names].reverse())}>Reorder</Button>
        <Button size="sm" onClick={() => setWorking(working === 'Sam' ? '' : 'Sam')}>Toggle working</Button>
      </div>
      {notice ? <p style={{ margin: 0, color: 'var(--color-text-muted)', font: 'var(--font-small)' }}>Content above the list. It moves the rows with it, without an animation.</p> : null}
      <DepartmentList label="Departments">
        {names.map((name) => (
          <DepartmentRow key={name} name={name} role="Role" {...base} working={name === working} />
        ))}
      </DepartmentList>
    </div>
  );
}

export const ListMotion: Story = {
  name: 'List motion',
  parameters: { docs: { description: { story: 'Rows enter one after the other (at most 6 steps), a removed row fades out (fast) and then its gap closes (fold) in one movement while the rows above stay still, a reordered row glides to its place (base), content above the list that comes or goes never makes the rows glide, even at the next render, and the working Dot breathes on the shared 1600 ms rhythm. Under reduced motion rows appear and go at once and the Dot is steady.' } } },
  render: () => <MotionList />,
};

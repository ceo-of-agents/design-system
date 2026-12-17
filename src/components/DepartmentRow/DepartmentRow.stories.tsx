import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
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
          'One department in a `DepartmentList` (`ul` of `li`): a 28 px department avatar, "Name (Role)" with the role muted, and a static teal Dot at the right edge while an agent works. On hover, and while focus is inside the row, a skills icon button and a quiet "Chat" button appear on a soft plate over the end of the row, so the name never truncates at rest. The row is not a tab stop; its buttons are. The full "Name (Role)" appears in a tooltip only while the text is truncated.',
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

export const BothThemes: Story = {
  name: 'State grid, light and dark',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <ThemeSplit>
      <Grid />
    </ThemeSplit>
  ),
};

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

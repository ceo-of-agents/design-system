import type { Meta, StoryObj } from '@storybook/react';
import { DepartmentList, DepartmentRow } from '../DepartmentRow/DepartmentRow';
import { OrgChartNode } from '../OrgChart/OrgChart';
import { departments, withActions } from '../OrgChart/sample';
import { StateGrid } from '../_internal/controls-story-kit';
import { RoleActions } from './RoleActions';
import type { RoleActionsProps } from './RoleActions';

const action = (label: string) => ({ label, onClick: () => undefined });
const all = { schedule: action('Scheduled: Sam'), skills: action('Skills: Sam'), chat: action('Chat: Sam') };

const meta: Meta<typeof RoleActions> = {
  title: 'Molecules/Role actions',
  tags: ['autodocs'],
  component: RoleActions,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Scheduled, skills and chat of one role, as 24 px icon buttons, always in that order and always visible, on department rows and on org chart nodes. Each has its name as a tooltip. No number, dot or mark.',
      },
    },
  },
  args: all,
};
export default meta;
type Story = StoryObj<typeof RoleActions>;

export const Playground: Story = {};

const rows: Array<{ label: string; props: RoleActionsProps }> = [
  { label: 'All three', props: all },
  { label: 'No clock', props: { ...all, schedule: undefined } },
  { label: 'No skills', props: { ...all, skills: undefined } },
  { label: 'No chat', props: { ...all, chat: undefined } },
  { label: 'Muted', props: { ...all, muted: true } },
  {
    label: 'Long labels',
    props: {
      schedule: action('Scheduled: Quinn the very long department name'),
      skills: action('Skills: Quinn the very long department name'),
      chat: action('Chat: Quinn the very long department name'),
    },
  },
];

const force = (state: string) => (el: HTMLSpanElement | null) => {
  if (state !== 'rest') el?.querySelector('button')?.classList.add(`is-${state}`);
};

export const StateGridStory: Story = {
  name: 'State grid',
  render: () => (
    <StateGrid
      states={['rest', 'hover', 'focus', 'pressed'] as const}
      rows={rows.map(({ label, props }) => ({ label, render: (state) => <RoleActions {...props} ref={force(state)} /> }))}
    />
  ),
};

export const OnARow: Story = {
  name: 'On a row',
  render: () => (
    <DepartmentList label="Departments" style={{ width: 'var(--size-panel-side)' }}>
      <DepartmentRow name="Sam" role="Engineering" className="is-hover" scheduleLabel="Scheduled: Sam" onSchedule={() => undefined} skillsLabel="Skills: Sam" onSkills={() => undefined} chatLabel="Chat: Sam" onChat={() => undefined} />
    </DepartmentList>
  ),
};

export const OnANode: Story = {
  name: 'On a node',
  render: () => (
    <div role="tree" aria-label="Org chart" style={{ display: 'flex', gap: 'var(--space-16)' }}>
      {[false, true].map((dimmed) => (
        <OrgChartNode
          key={String(dimmed)}
          node={withActions(departments[0]!)}
          level={3}
          tabStop={!dimmed}
          dimmed={dimmed}
          helpersLabel="Helpers"
          menuButtonLabel="More about Sam"
          menuLabel="Actions for Sam"
          workersMoreLabel={(n) => `+${n} more`}
        />
      ))}
    </div>
  ),
};

import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import type { ComponentProps } from 'react';
import { OrgChart } from './OrgChart';
import { ceo, cos, departments, legend } from './sample';

const meta: Meta<typeof OrgChart> = {
  title: 'Organisms/Org chart',
  tags: ['autodocs'],
  component: OrgChart,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The org chart view: a tree of the CEO, the chief of staff and the departments on a balanced grid that follows the width (no horizontal scroll), a legend, and optional skills (count under each node, pills with "Show skills" on). One roving tab stop; arrow keys move between nodes. Edges are drawn with plain borders.',
      },
    },
  },
  args: {
    label: 'Org chart',
    ceo,
    cos,
    departments,
    backLabel: 'Back to chat',
    emptyTitle: 'No departments yet',
    emptyText: 'Robin does the work for now. Ask Robin to add a department when one kind of work keeps coming back.',
    helpersLabel: 'Helpers',
    menuButtonLabel: (n: string) => `More about ${n}`,
    menuLabel: (n: string) => `Actions for ${n}`,
    legend,
  },
};
export default meta;
type Story = StoryObj<typeof OrgChart>;

export const Playground: Story = {};

function WithSkillsChart(args: ComponentProps<typeof OrgChart>) {
  const [on, setOn] = useState(true);
  return <OrgChart {...args} skillsSwitchLabel="Show skills" showSkills={on} onShowSkillsChange={setOn} skillsStatus={on ? 'Skills shown: 6' : 'Skills hidden'} />;
}

export const WithSkills: Story = {
  name: 'Show skills on',
  render: (args) => <WithSkillsChart {...args} />,
};

export const SevenDepartments: Story = {
  name: 'Seven departments, four columns',
  args: {
    columns: 4,
    departments: Array.from({ length: 7 }, (_, i) => ({ ...departments[i % 2]!, id: `d${i}`, name: ['Sam', 'Lee', 'Alex', 'Kai', 'Max', 'Eli', 'Noa'][i]!, status: undefined })),
  },
};

export const Empty: Story = { args: { departments: [] } };
export const Loading: Story = { args: { state: 'loading', loadingLabel: 'Loading the org chart' } };
export const ErrorState: Story = {
  name: 'Error',
  args: { state: 'error', error: { title: 'Could not read org.yaml.', reason: 'Line 4: bad indentation', actionLabel: 'Ask Robin to fix it' } },
};
export const StaleError: Story = {
  name: 'Stale error',
  args: { staleError: 'Could not read org.yaml. Showing the org as of 10:42.' },
};

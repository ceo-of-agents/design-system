import type { Meta, StoryObj } from '@storybook/react';
import { OrgNodeTasks } from './OrgNodeTasks';
import { allTasks, longTask, sampleTasks, task } from './sample';

const meta: Meta<typeof OrgNodeTasks> = {
  title: 'Molecules/Org node tasks',
  tags: ['autodocs'],
  component: OrgNodeTasks,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The tasks under a node of the org chart, as wide as the node and with no card: a clock, the name on one line and the next run under it, or a status mark when the task needs attention. Up to three, then "Show all". The items are tree items one level below their node; the chart moves between them with the arrow keys.',
      },
    },
  },
  args: { ownerId: 'eng', level: 4, tasks: sampleTasks(3) },
  decorators: [
    (Story) => (
      <div role="tree" aria-label="Org chart">
        <Story />
      </div>
    ),
  ],
};
export default meta;
type Story = StoryObj<typeof OrgNodeTasks>;

export const Playground: Story = {};
export const None: Story = { args: { tasks: [] } };
export const One: Story = { args: { tasks: sampleTasks(1) } };
export const Two: Story = { args: { tasks: sampleTasks(2) } };
export const Three: Story = {};
export const Four: Story = { args: { tasks: sampleTasks(4), allTasks: allTasks(4, 'Sam') } };
export const Twelve: Story = { args: { tasks: sampleTasks(12), allTasks: allTasks(12, 'Sam') } };
export const FailedFirst: Story = {
  name: 'Failed first',
  args: { tasks: [task('f', 'Nightly tests', { problem: { tone: 'failed', label: 'Failed' } }), ...sampleTasks(2)] },
};
export const CheckFirst: Story = {
  name: 'Check first',
  args: { tasks: [task('c', 'Release notes', { problem: { tone: 'action', label: 'Check this' } }), ...sampleTasks(2)] },
};
export const Lines: Story = {
  name: 'No name, only how often, one line',
  args: {
    tasks: [
      task('n', 'Task with no name'),
      task('h', 'Renewal dates', { when: 'Every Monday at 07:45' }),
      task('o', 'Terms check', { when: undefined }),
    ],
  },
};
export const Long: Story = {
  name: 'Long name and long frequency',
  args: { tasks: [longTask, task('s', 'A name that is cut and has no tooltip of its own')] },
};

/** Hover and focus, forced. */
export const States: Story = {
  render: (args) => (
    <div>
      {(['is-hover', 'is-focus'] as const).map((state) => (
        <div
          key={state}
          ref={(el) => {
            el?.querySelector('.ds-org-task')?.classList.add(state);
            el?.querySelector('.ds-org-task--all')?.classList.add(state);
          }}
        >
          <OrgNodeTasks {...args} tasks={[task('f', `Nightly tests (${state})`, { problem: { tone: 'failed', label: 'Failed' } }), ...sampleTasks(3)]} allTasks={allTasks(4, 'Sam')} />
        </div>
      ))}
    </div>
  ),
};

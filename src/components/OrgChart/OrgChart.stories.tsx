import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import type { ComponentProps } from 'react';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { OrgChart, OrgDashedPillSample, OrgLineSample, orgSkillCount } from './OrgChart';
import type { OrgLegendItem, OrgNodeData, OrgNodeWorkers } from './OrgChart';
import { ceo, cos, cosWithSkills, departments, legend, twoRowDepartments, withActions } from './sample';
import { allTasks, longTask, sampleTasks, task } from '../OrgNodeTasks/sample';
import { ProcessLineList } from '../ProcessLine/ProcessLine';
import { runs, same } from '../DispatchIndicator/story-data';

/** The helpers of a node: workers and readers by the end of the file name, any other by its name. */
const helpersOf = (names: string[]) => ({
  model: 'Sonnet',
  names,
  kinds: Object.fromEntries<NonNullable<OrgNodeWorkers['kinds']>[string]>(
    names.flatMap((n): [string, NonNullable<OrgNodeWorkers['kinds']>[string]][] =>
      n.endsWith('-worker') ? [[n, { kind: 'worker', label: 'Worker' }]] : n.endsWith('-reader') ? [[n, { kind: 'reader', label: 'Reader' }]] : [],
    ),
  ),
  descriptions: Object.fromEntries(names.map((n) => [n, n.endsWith('-reader') ? 'Reads code and answers questions about it.' : 'Does the work and writes the files.'])),
});

const meta: Meta<typeof OrgChart> = {
  title: 'Organisms/Org chart',
  tags: ['autodocs'],
  component: OrgChart,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The org chart view: a tree of the CEO, the chief of staff and the departments on a balanced grid that follows the width (no horizontal scroll), a legend, the role actions in each node, up to three tasks under it, and optional skills (pills with "Show skills" on, which hides the tasks). One roving tab stop; arrow keys move between nodes and their tasks. Edges are drawn with plain borders.',
      },
    },
  },
  args: {
    label: 'Org chart',
    ceo,
    cos: withActions(cos),
    departments: departments.map(withActions),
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
    departments: Array.from({ length: 7 }, (_, i) => {
      const name = ['Sam', 'Lee', 'Alex', 'Kai', 'Max', 'Eli', 'Noa'][i]!;
      const agent = name.toLowerCase();
      return {
        ...departments[i % 2]!,
        id: `d${i}`,
        name,
        status: undefined,
        workers: helpersOf([`${agent}-reader`, `${agent}-worker`]),
        skills: { countLabel: 'No skills', ariaLabel: `No skills for ${name}. Open skills.` },
      };
    }),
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

// The skills layer, static: pills with markers, "+n" pills, dashed links, lit and dimmed sets.
const skillDepartments: OrgNodeData[] = [
  {
    ...departments[0]!,
    workers: helpersOf(['sam-reader', 'sam-worker', 'sam-checker']),
    skills: {
      countLabel: '3 skills',
      ariaLabel: '3 skills for Sam, one needs a check. Open skills.',
      marker: 'needs-check',
      moreLabel: '+1',
      pills: [
        { id: 'review', name: 'code-review', markers: [{ kind: 'needs-check', label: 'Needs a check' }], usedByCosLabel: 'Used by Robin', alsoUsedBy: ['des'] },
        { id: 'release', name: 'release', plugin: 'ship', pluginLine: 'release from ship', markers: [{ kind: 'needs-tools', label: 'Needs tools or plugin files' }, { kind: 'adapted', label: 'Adapted by this org' }] },
      ],
    },
  },
  {
    ...departments[1]!,
    skills: {
      countLabel: '2 skills',
      ariaLabel: '2 skills for Lee. Open skills.',
      pills: [{ id: 'brand', name: 'brand-voice', markers: [{ kind: 'changed', label: 'The original changed' }] }],
    },
  },
  departments[2]!,
  departments[3]!,
];
const skillsArgs = {
  departments: skillDepartments,
  skillsSwitchLabel: 'Show skills',
  showSkills: true,
  moreSkillsLabel: '+4 more skills',
  skillsStatus: 'Skills shown: 6',
  columns: 3,
};

export const SkillsLayer: Story = { name: 'Skills layer', args: skillsArgs };
export const SkillsLit: Story = {
  name: 'Skills layer, one department lit, others dimmed',
  args: { ...skillsArgs, highlight: { nodeId: 'eng' } },
};
export const SkillLit: Story = {
  name: 'Skills layer, one pill lit',
  args: { ...skillsArgs, highlight: { pillId: 'review' } },
};
// Two rows of departments: each skill is drawn once, in the band under the lowest row that holds one of its users, with its links.
const twoRowArgs = {
  cos: cosWithSkills,
  departments: twoRowDepartments,
  skillsSwitchLabel: 'Show skills',
  showSkills: true,
  moreSkillsLabel: '+4 more skills',
  skillsStatus: `Skills shown: ${orgSkillCount([cosWithSkills, ...twoRowDepartments])}`,
  columns: 3,
};
export const SkillsTwoRows: Story = {
  name: 'Skills layer, two rows of departments',
  args: twoRowArgs,
  parameters: {
    docs: {
      description: {
        story:
          'Each skill is drawn once, centred under its users in the band under the lowest row that holds one of them (32 below that row\'s nodes), pushed apart with 8 gaps and wrapped to more rows 12 apart. Its dashed links are always drawn: from the pill up to a shared bus, then to each user node. The shared skill code-review is used by Sam and Lee (first row), Max (second row) and the chief of staff: it sits under the second row and its links climb through the gaps between the nodes. Skills only the chief of staff uses sit in a short row right of its node, linked to it. Hover or focus on a pill or a node draws its links in secondary text, 1.5 px. A clear lane stays open for the trunk to the lower row.',
      },
    },
  },
};
export const SkillsTwoRowsShared: Story = {
  name: 'Skills layer, two rows, shared skill lit',
  args: { ...twoRowArgs, highlight: { pillId: 'review' } },
};
export const HandoffWaiting: Story = {
  name: 'Handoff waiting',
  args: { departments: [{ ...departments[1]!, status: { kind: 'handoff', text: '2 handoffs waiting' } }], columns: 1 },
};
export const LooksFileNote: Story = {
  name: 'Looks file note',
  args: { looksNote: { tone: 'warning', text: 'The look of Sam has a problem: the colour is not allowed.', actionLabel: 'Ask Robin to fix' } },
};
export const LooksFileNoteOldFile: Story = {
  name: 'Looks file note, old file ignored',
  args: { looksNote: { tone: 'neutral', text: 'Old look file ignored.' } },
};

const fullLegend: OrgLegendItem[] = [
  { id: 'line', sample: <OrgLineSample />, text: 'You talk to Robin. Robin briefs the departments.' },
  { id: 'handoff', sample: <Icon name="transfer" size={12} />, text: 'A chat ends with a handoff note for Robin.' },
  { id: 'helpers', sample: <OrgDashedPillSample />, text: 'Helpers and the model they run on.' },
  { id: 'file', text: 'From org.yaml, updated 2 minutes ago' },
];
export const Legend: Story = {
  name: 'Legend, all rows',
  args: { ...skillsArgs, legend: fullLegend, highlight: undefined },
};

function AddNodeChart(args: ComponentProps<typeof OrgChart>) {
  const [count, setCount] = useState(departments.length - 1);
  const shown = departments.slice(0, count);
  return (
    <div>
      <div style={{ display: 'flex', gap: 'var(--space-8)', padding: 'var(--space-16)' }}>
        <Button size="sm" disabled={count >= departments.length} onClick={() => setCount(count + 1)}>Add a department</Button>
        <Button size="sm" disabled={count <= 0} onClick={() => setCount(count - 1)}>Remove a department</Button>
      </div>
      <OrgChart {...args} departments={shown} />
    </div>
  );
}

export const NodeMotion: Story = {
  name: 'New and removed nodes',
  parameters: { docs: { description: { story: 'A new node pops in (base) and its edge draws on after it (fold); a removed node fades out (fast). A working node breathes; hover only changes the border (fast); nodes never scale when pressed. Reduced motion: a one-frame fade, no pop, no draw.' } } },
  render: (args) => <AddNodeChart {...args} />,
};

export const SkillHooks: Story = {
  name: 'Skill pill hooks',
  parameters: { docs: { description: { story: 'Optional hooks: `onSkillOpen` (click, Enter, Space), `onSkillMenu` (right click, Menu key or Shift+F10 opens the menu "Actions for {skill}" with Open, Open the role skills and Check first; `skillMenuLabels` changes the texts) and `onMoreSkillsOpen` (the "+n" pills become buttons in the same keyboard group). Nothing changes while they are unset.' } } },
  args: { ...skillsArgs, onSkillOpen: () => undefined, onSkillMenu: () => undefined, onMoreSkillsOpen: () => undefined },
};

export const NodeAttentionAndMenu: Story = {
  name: 'Node avatar button and menu',
  parameters: { docs: { description: { story: 'A node can carry `onAvatarClick` with `avatarLabel`. With a `menu`, the menu also opens on right click and on the Menu key or Shift+F10.' } } },
  args: {
    departments: departments.map((d, i) => (i === 0
      ? { ...d, onAvatarClick: () => undefined, avatarLabel: `Open the look of ${d.name}`, menu: [{ id: 'rename', label: 'Rename', onSelect: () => undefined }] }
      : d)),
  },
};

export const LookProblemAndRetry: Story = {
  name: 'Look problem and stale error with action',
  parameters: { docs: { description: { story: '`OrgNodeData.lookProblem` draws a warning line under the node. `staleError` may be an object with `actionLabel` and `onAction`. `onSkillHighlight` reports hover and focus on a pill;' } } },
  args: {
    ...skillsArgs,
    onSkillHighlight: () => undefined,
    staleError: { text: 'Could not read org.yaml. Showing the org as of 10:42.', actionLabel: 'Try again', onAction: () => undefined },
    departments: skillDepartments.map((d, i) => (i === 0 ? { ...d, lookProblem: 'The look could not be read' } : d)),
  },
};

// The legend is the footer of the view: it sits at the bottom of a short chart and at the end of a tall one.
function ViewHeight({ height, children }: { height: string; children: React.ReactNode }) {
  return <div style={{ display: 'flex', flexDirection: 'column', height, overflow: 'auto' }}>{children}</div>;
}
export const LegendFooterShortOrg: Story = {
  name: 'Legend footer, short org',
  parameters: { docs: { description: { story: 'Three departments in a view taller than the chart: the legend is a row at the bottom of the view, above it a hairline, with free space between the chart and the legend.' } } },
  args: { departments: departments.slice(0, 3), columns: 3, legend: fullLegend },
  render: (args) => (
    <ViewHeight height="800px">
      <OrgChart {...args} />
    </ViewHeight>
  ),
};
export const LegendFooterTallOrg: Story = {
  name: 'Legend footer, tall org',
  parameters: { docs: { description: { story: 'Taller than the view: the legend is at the end of the scrolling content, not sticky.' } } },
  args: { ...twoRowArgs, legend: fullLegend },
  render: (args) => (
    <ViewHeight height="480px">
      <OrgChart {...args} />
    </ViewHeight>
  ),
};

// Role actions and tasks.
const roles = departments.map(withActions);
const [sam, lee, alex, kai] = roles as [OrgNodeData, OrgNodeData, OrgNodeData, OrgNodeData];
const withTasks = (node: OrgNodeData, count: number, extra: Partial<OrgNodeData> = {}): OrgNodeData => {
  const tasks = sampleTasks(count, node.id);
  return { ...node, tasks, allTasks: allTasks(count, node.name), scheduled: count > 0 ? { label: `${count} scheduled` } : undefined, ...extra };
};
const tasksLegend = 'Tasks that are on, read today at 10:40.';
const legendWithHelpers: OrgLegendItem[] = [
  legend[0]!,
  { id: 'helpers', sample: <OrgDashedPillSample />, text: 'Helpers of a department.' },
  legend[1]!,
];
const taskArgs = {
  cos: withTasks(withActions(cos), 1),
  departments: [withTasks(sam, 4), withTasks(lee, 3), withTasks(alex, 2), withTasks(kai, 0)],
  columns: 4,
  legend: legendWithHelpers,
  tasksLegend,
};

export const Tasks: Story = { name: 'Tasks: one, four, three, two, none', args: taskArgs };
export const TwelveTasks: Story = { name: 'Tasks: twelve', args: { ...taskArgs, departments: [withTasks(sam, 12), withTasks(lee, 1)], columns: 2 } };
export const TasksWithoutLegendText: Story = { name: 'Tasks, legend without the tasks line', args: { ...taskArgs, tasksLegend: undefined } };

export const TaskVariants: Story = {
  name: 'Tasks: failed, check, no name, only how often, one line, long',
  args: {
    ...taskArgs,
    cos: withActions(cos),
    columns: 4,
    departments: [
      { ...sam, tasks: [task('f', 'Nightly tests', { problem: { tone: 'failed', label: 'Failed' } }), task('q', 'Dependency report', { when: '4 Jan, 14:00' })] },
      { ...lee, tasks: [task('c', 'Release notes', { problem: { tone: 'action', label: 'Check this' } }), task('n', 'Task with no name', { when: 'Friday at 13:00' })] },
      { ...alex, inert: false, status: { kind: 'idle', text: 'Chat open' }, tasks: [task('h', 'Renewal dates', { when: 'Every Monday at 07:45' }), task('o', 'Terms check', { when: undefined })] },
      { ...kai, tasks: [longTask, task('t', 'Invoices', { when: 'Once, Friday at 16:00' })] },
    ],
  },
};

export const SkillProblems: Story = {
  name: 'Skill problem line: short, wrapping, with a look problem',
  args: {
    columns: 3,
    departments: [
      { ...sam, skills: { countLabel: '1 skill' }, skillProblem: 'Needs tools' },
      { ...lee, skills: { countLabel: '2 skills' }, skillProblem: '1 skill needs a check' },
      { ...kai, skills: { countLabel: '12 skills' }, lookProblem: 'The look could not be read', skillProblem: '12 skills are missing tools or plugin files' },
    ],
  },
};

export const InertNode: Story = {
  name: 'Agent file missing: no chat button',
  args: { departments: [withTasks(alex, 1), sam], columns: 2 },
};

function TasksWithSkills(args: ComponentProps<typeof OrgChart>) {
  const [on, setOn] = useState(args.showSkills ?? false);
  return <OrgChart {...args} skillsSwitchLabel="Show skills" showSkills={on} onShowSkillsChange={setOn} skillsStatus={on ? 'Skills shown' : 'Skills hidden'} />;
}
const skilledTasks = skillDepartments.map((d, i) => withTasks(withActions(d), [4, 2, 1, 0][i]!));

export const TasksAndSkills: Story = {
  name: 'Tasks, with the Show skills switch',
  args: { ...taskArgs, departments: skilledTasks, showSkills: false, moreSkillsLabel: '+4 more skills' },
  render: (args) => <TasksWithSkills {...args} />,
};
export const TasksHiddenBySkills: Story = {
  name: 'Tasks, skills shown (no tasks drawn)',
  args: { ...TasksAndSkills.args, showSkills: true },
  render: (args) => <TasksWithSkills {...args} />,
};

function ArrivingTasks(args: ComponentProps<typeof OrgChart>) {
  const [count, setCount] = useState(0);
  return (
    <div>
      <div style={{ display: 'flex', gap: 'var(--space-8)', padding: 'var(--space-16)' }}>
        <Button size="sm" disabled={count >= 5} onClick={() => setCount(count + 1)}>Add a task</Button>
        <Button size="sm" disabled={count <= 0} onClick={() => setCount(count - 1)}>Remove a task</Button>
      </div>
      <OrgChart {...args} departments={[withTasks(sam, count), withTasks(lee, 1)]} />
    </div>
  );
}
export const TasksMotion: Story = {
  name: 'Tasks arriving and leaving',
  parameters: { docs: { description: { story: 'A task that arrives after the chart fades in (fast, appear); one that goes fades out in place (fast, exit). No height animation. Under reduced motion both are at once.' } } },
  args: { columns: 2, tasksLegend },
  render: (args) => <ArrivingTasks {...args} />,
};

// The app window at its smallest: 960 wide, the rail and a 300 side panel leave about 600 for the chart, in two columns.
const appArgs = {
  cos: withTasks(withActions(cos), 1),
  departments: [withTasks(sam, 5), withTasks(lee, 3, { skillProblem: '1 skill needs a check', skills: { countLabel: '2 skills' } }), withTasks(kai, 1, { workers: helpersOf(['kai-drafts', 'kai-research']) }), alex],
  legend: legendWithHelpers,
  tasksLegend,
};
function AppCanvas({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', width: 'calc(var(--size-panel-side) * 3 + var(--space-48) + var(--space-12))', height: '100vh' }}>
      <div style={{ width: 'calc(var(--space-48) + var(--space-12))', flex: 'none', background: 'var(--color-bg-side)' }} />
      <div style={{ display: 'flex', flex: '1 1 auto', flexDirection: 'column', minWidth: 0, overflow: 'auto' }}>{children}</div>
      <div style={{ width: 'var(--size-panel-side)', flex: 'none', background: 'var(--color-bg-side)' }} />
    </div>
  );
}
export const AppAt960: Story = {
  name: 'App canvas, 960 wide with a 300 panel',
  args: appArgs,
  render: (args) => (
    <AppCanvas>
      <OrgChart {...args} />
    </AppCanvas>
  ),
};

const longer = (text: string) => `${text} and a bit more`;
const stretch = (node: OrgNodeData): OrgNodeData => ({
  ...node,
  role: node.role ? longer(node.role) : undefined,
  status: node.status ? { ...node.status, text: longer(node.status.text) } : undefined,
  skillProblem: node.skillProblem ? longer(node.skillProblem) : undefined,
  tasks: node.tasks?.map((t) => ({ ...t, name: longer(t.name), when: t.when ? longer(t.when) : undefined, problem: t.problem ? { ...t.problem, label: longer(t.problem.label) } : undefined })),
  allTasks: node.allTasks ? { ...node.allTasks, label: longer(node.allTasks.label), ariaLabel: longer(node.allTasks.label) } : undefined,
});
export const AppAt960LongText: Story = {
  name: 'App canvas, 960 wide, text about 30% longer',
  args: {
    ...appArgs,
    cos: stretch(appArgs.cos),
    departments: appArgs.departments.map(stretch),
    legend: legendWithHelpers.map((i) => ({ ...i, text: longer(String(i.text)) })),
    tasksLegend: longer(tasksLegend),
  },
  render: AppAt960.render,
};

export const TasksDimmed: Story = {
  name: 'Tasks, others dimmed by a highlight',
  args: { ...taskArgs, highlight: { nodeId: 'eng' } },
};

export const NodeTooltip: Story = {
  name: 'Node with its own tooltip and icons',
  parameters: { docs: { description: { story: 'One tooltip at a time: over an icon only the icon\'s tooltip shows; back on the node, the node\'s tooltip shows again after its delay.' } } },
  args: { departments: [{ ...sam, tooltip: '4 skills' }], columns: 1 },
};

const helperArgs = {
  departments: [
    withActions({ ...departments[0]!, skills: undefined, workers: helpersOf(['sam-reader', 'sam-worker']), tooltip: <ProcessLineList label="Helpers of Sam" showKind="family" items={runs(same)[0]!.helpers!} /> }),
    withActions({ ...departments[1]!, workers: helpersOf(['lee-worker', 'lee-reader', 'translator-of-the-long-answers']) }),
    withActions({ ...departments[2]!, inert: false, workers: helpersOf(['translator', 'alex-reader', 'alex-worker', 'kai-reader', 'kai-worker', 'robin-reader', 'robin-worker', 'lee-reader', 'lee-worker', 'sam-reader']) }),
    withActions({ ...departments[3]!, workers: helpersOf(['kai-worker', 'kai-reader']) }),
  ],
  cos: withActions({ ...cosWithSkills, workers: helpersOf(['robin-reader', 'robin-worker']) }),
  helpersLegend: {
    text: 'Each department has its own helpers.',
    kinds: { worker: 'Worker: does the work and writes.', reader: 'Reader: reads and searches.', other: 'Another kind of helper.' },
  },
  tasksLegend: 'Scheduled tasks, checked at 10:42.',
  columns: 2,
};

export const Helpers: Story = {
  name: 'Helpers under a node',
  parameters: { docs: { description: { story: 'A caption with the model and one icon per helper; another kind has its name; what does not fit is "+n". One tooltip for the whole row. The legend names every kind among the helpers, those in "+n" too.' } } },
  args: helperArgs,
};

export const HelpersDimmed: Story = { name: 'Helpers under a dimmed node', args: { ...helperArgs, showSkills: true, skillsSwitchLabel: 'Show skills', highlight: { nodeId: 'cos' } } };

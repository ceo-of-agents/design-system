import { OrgLineSample } from './OrgChart';
import type { OrgNodeData } from './OrgChart';

/** A node with the three role actions, named after its role. */
export const withActions = (node: OrgNodeData): OrgNodeData => ({
  ...node,
  actions: {
    schedule: { label: `Scheduled: ${node.name}`, onClick: () => undefined },
    skills: { label: `Skills: ${node.name}`, onClick: () => undefined },
    chat: { label: `Chat: ${node.name}`, onClick: () => undefined },
  },
});

export const ceo: OrgNodeData = { id: 'ceo', kind: 'ceo', name: 'You', role: 'CEO', status: { kind: 'waiting', text: '3 waiting on you' } };
export const cos: OrgNodeData = {
  id: 'cos',
  kind: 'cos',
  name: 'Robin',
  role: 'Chief of staff',
  model: 'Opus',
  status: { kind: 'idle', text: 'Chat open' },
  menu: [{ id: 'skills', label: 'Skills' }, { id: 'look', label: 'Change look' }],
};
export const departments: OrgNodeData[] = [
  {
    id: 'eng',
    kind: 'department',
    name: 'Sam',
    role: 'Engineering',
    model: 'Opus',
    avatar: { look: 'blue', icon: 'terminal' },
    status: { kind: 'working', text: 'Working' },
    workers: {
      model: 'Sonnet',
      names: ['sam-reader', 'sam-worker', 'sam-checker'],
      kinds: { 'sam-reader': { kind: 'reader', label: 'Reader' }, 'sam-worker': { kind: 'worker', label: 'Worker' } },
    },
    skills: { countLabel: '4 skills', ariaLabel: '4 skills for Sam. Open skills.', pills: [{ id: 'a', name: 'code-review' }, { id: 'b', name: 'release', plugin: 'ship', pluginLine: 'release from ship' }] },
    menu: [{ id: 'chat', label: 'Open chat' }, { id: 'skills', label: 'Skills' }, { id: 'look', label: 'Change look' }],
  },
  {
    id: 'des',
    kind: 'department',
    name: 'Lee',
    role: 'Design',
    model: 'Opus',
    avatar: { look: 'pink', icon: 'image' },
    status: { kind: 'handoff', text: '2 handoffs waiting' },
    skills: { countLabel: 'No skills', ariaLabel: 'No skills for Lee. Open skills.' },
  },
  {
    id: 'leg',
    kind: 'department',
    name: 'Alex',
    role: 'Legal',
    avatar: { look: 'moss' },
    status: { kind: 'missing', text: 'Agent file missing' },
    skills: { countLabel: 'No skills', ariaLabel: 'No skills for Alex. Open skills.' },
    inert: true,
  },
  {
    id: 'fin',
    kind: 'department',
    name: 'Kai',
    role: 'Finance',
    avatar: { look: 'blue' },
    status: { kind: 'handing', text: 'Handing over' },
    skills: { countLabel: 'No skills', ariaLabel: 'No skills for Kai. Open skills.' },
  },
];

/** The chief of staff with skills, for charts that show the skills layer. */
export const cosWithSkills: OrgNodeData = {
  ...cos,
  skills: {
    countLabel: '2 skills',
    ariaLabel: '2 skills for Robin. Open skills.',
    pills: [
      { id: 'plan', name: 'weekly-plan', usedByCosLabel: 'Used by Robin' },
      { id: 'triage', name: 'inbox-triage', markers: [{ kind: 'adapted', label: 'Adapted by this org' }], usedByCosLabel: 'Used by Robin' },
    ],
  },
};

/**
 * Six departments for two rows of three. The skill `review` is owned by Sam and also used by Lee (same row) and Max (second
 * row), so it has one pill in each band. With the chief of staff's two, the chart shows nine distinct skills.
 */
export const twoRowDepartments: OrgNodeData[] = [
  {
    ...departments[0]!,
    skills: {
      countLabel: '3 skills',
      ariaLabel: '3 skills for Sam, one needs a check. Open skills.',
      marker: 'needs-check',
      pills: [
        { id: 'review', name: 'code-review', markers: [{ kind: 'needs-check', label: 'Needs a check' }], usedByCosLabel: 'Used by Robin', alsoUsedBy: ['des', 'ops'] },
        { id: 'release', name: 'release', plugin: 'ship', pluginLine: 'release from ship', markers: [{ kind: 'needs-tools', label: 'Needs tools or plugin files' }] },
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
  { ...departments[2]!, status: { kind: 'idle', text: 'Idle' }, inert: false, skills: { countLabel: 'No skills', ariaLabel: 'No skills for Alex. Open skills.' } },
  {
    ...departments[3]!,
    status: { kind: 'idle', text: 'Idle' },
    workers: {
      model: 'Sonnet',
      names: ['kai-reader', 'kai-worker'],
      kinds: { 'kai-reader': { kind: 'reader', label: 'Reader' }, 'kai-worker': { kind: 'worker', label: 'Worker' } },
    },
    skills: {
      countLabel: '2 skills',
      ariaLabel: '2 skills for Kai. Open skills.',
      pills: [{ id: 'budget', name: 'budget-check' }, { id: 'invoice', name: 'invoice-draft', plugin: 'books', pluginLine: 'invoice-draft from books' }],
    },
  },
  {
    id: 'ops',
    kind: 'department',
    name: 'Max',
    role: 'Operations',
    avatar: { look: 'moss' },
    status: { kind: 'working', text: 'Working' },
    skills: { countLabel: '2 skills', ariaLabel: '2 skills for Max. Open skills.', pills: [{ id: 'runbook', name: 'runbook', markers: [{ kind: 'adapted', label: 'Adapted by this org' }] }] },
  },
  {
    id: 'sup',
    kind: 'department',
    name: 'Eli',
    role: 'Support',
    avatar: { look: 'pink' },
    status: { kind: 'idle', text: 'Idle' },
    skills: {
      countLabel: '3 skills',
      ariaLabel: '3 skills for Eli. Open skills.',
      moreLabel: '+1',
      pills: [{ id: 'reply', name: 'reply-draft' }],
    },
  },
];

export const legend = [
  { id: 'line', sample: <OrgLineSample />, text: 'You talk to Robin. Robin briefs the departments.' },
  { id: 'file', text: 'From org.yaml, updated 2 minutes ago' },
];

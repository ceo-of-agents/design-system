import { OrgLineSample } from './OrgChart';
import type { OrgNodeData } from './OrgChart';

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
    workers: { model: 'Sonnet', names: ['sam-reader', 'sam-worker', 'sam-checker'] },
    skills: { countLabel: '4 skills', ariaLabel: '4 for Sam. Open skills.', pills: [{ id: 'a', name: 'code-review' }, { id: 'b', name: 'release', plugin: 'ship' }] },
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

export const legend = [
  { id: 'line', sample: <OrgLineSample />, text: 'You talk to Robin. Robin briefs the departments.' },
  { id: 'file', text: 'Read from org.yaml, updated 2 minutes ago' },
];

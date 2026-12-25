import type { OrgNodeAllTasks, OrgNodeTask } from './OrgNodeTasks';

/** One sample task; `when` defaults to a next run. */
export const task = (id: string, name: string, extra: Partial<OrgNodeTask> = {}): OrgNodeTask => ({
  id,
  name,
  when: 'Tomorrow at 10:15',
  ariaLabel: [name, extra.when, extra.problem?.label].filter(Boolean).join(', '),
  onOpen: () => undefined,
  ...extra,
});

const names = ['Build check', 'Dependency report', 'Release notes', 'Backlog review', 'Link check', 'Licence audit'];
const times = ['Tomorrow at 10:15', '4 Jan, 14:00', 'Every Monday at 07:45', 'Once, Friday at 16:00', '1 Feb, 11:30'];

export const sampleTasks = (count: number, owner = 'eng'): OrgNodeTask[] =>
  Array.from({ length: count }, (_, i) => task(`${owner}-${i + 1}`, names[i % names.length]!, { when: times[i % times.length]! }));

export const allTasks = (count: number, owner: string): OrgNodeAllTasks => ({
  label: `Show all ${count}`,
  ariaLabel: `Show all ${count} scheduled tasks of ${owner}`,
  onOpen: () => undefined,
});

export const longTask = task('long', 'Gather the open issues from every product repository', {
  when: 'Every month on the second and the twentieth at 11:00',
  tooltip: 'Gather the open issues from every product repository. Every month on the second and the twentieth at 11:00.',
});

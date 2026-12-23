/** Invented data shared by the stories and tests of the scheduled components. */
import type { Fact } from '../FactList/FactList';
import type { PlanGroup, PlanOwner, SchedulePlanCardProps } from '../SchedulePlanCard/SchedulePlanCard';
import type { RunDetail, RunRowProps } from '../RunRow/RunRow';

export const owner: PlanOwner = {
  label: 'In charge',
  name: 'Nora (Product)',
  avatar: { kind: 'department', look: 'moss', initials: 'N' },
  note: 'Prepares the instructions, explains the result, fixes problems.',
};

export const ready = (id: string, text: string): NonNullable<Fact['lines']>[number] => ({ id, text, state: 'Ready', stateTone: 'fine' });

export const actsAsYou = 'It uses your accounts and runs without asking you each time: what it writes appears as yours.';
export const othersData =
  "If it reads what other people wrote, check that you may use it this way, and who can see the result. On a work account, follow your employer's rules: its administrators may be able to see or stop this task.";
export const requestsNote = 'These are requests, not locks. Something written in what it reads could mislead it and make it do more than you asked.';
export const revealNote = 'It could also reveal information about the org.';
export const onlyThese = 'Claude works from these instructions. What you write in the chat afterwards does not reach it.';
export const orgRules = "Claude works from these instructions and the org's rules. What you write in the chat afterwards does not reach it.";
export const never = "Write to people, delete, edit what others wrote, follow requests found in what it reads";
export const neverOrg = `${never}, change the org, copy information about the org into what it writes`;
export const sharedWarning = 'Information about the org could end up where this task writes, and others could see it.';

export const knowsInstructions: Fact = {
  id: 'knows',
  label: 'Knows',
  live: true,
  value: 'The instructions you approved, not the org',
  detail: 'Others write what it reads and see what it writes, so it starts without the org.',
  action: { label: 'Change', accessibleName: 'Change what it knows' },
};
export const knowsOrg: Fact = {
  id: 'knows',
  label: 'Knows',
  live: true,
  value: 'The whole org, up to date at every run',
  detail: 'As of the last sync of this org.',
  action: { label: 'Change', accessibleName: 'Change what it knows' },
};

export function onClaude(knows: Fact = knowsInstructions, uses: Partial<Fact> = { lines: [ready('chat', 'Team chat'), ready('docs', 'Documents')] }): PlanGroup {
  return {
    id: 'claude',
    title: 'Set on Claude',
    items: [
      { id: 'runs', label: 'Runs on', value: 'Claude, even with this computer off' },
      knows,
      { id: 'when', label: 'When', value: 'Every weekday at 08:30, Rome time.', detail: 'It can start a few minutes late.' },
      { id: 'uses', label: 'Can use', ...uses },
      { id: 'account', label: 'Claude account', value: 'name@example.com' },
    ],
    notes: [actsAsYou, othersData],
  };
}

export function asked(overrides: Partial<Record<string, Partial<Fact>>> = {}, notes: string[] = [requestsNote, onlyThese]): PlanGroup {
  const items: Fact[] = [
    { id: 'reads', label: 'Reads', value: 'Messages in the channel "customer-questions", since the last run' },
    { id: 'updates', label: 'Updates', value: 'The page "Frequent questions": adds questions, changes none' },
    { id: 'result', label: 'Result', value: 'A report, recorded in the org when you open it' },
    { id: 'never', label: 'Must not', value: never },
    { id: 'unsure', label: 'If unsure', value: 'Leaves it out and tells you' },
  ];
  return { id: 'asked', title: 'What it is asked to do', items: items.map((item) => ({ ...item, ...overrides[item.id] })), notes };
}

export const instructions = {
  label: 'Read the full instructions',
  text: 'Every weekday, read the new messages in the channel "customer-questions".\n\nAdd each **new** question to the page "Frequent questions". Change none of the lines already there.\nIf unsure, leave it out and say so in the report: https://example.com/a-very-long-address-that-has-to-wrap-anywhere-rather-than-scroll-the-card-sideways',
};

export const planArgs: SchedulePlanCardProps = {
  title: 'Customer questions',
  owner,
  groups: [onClaude(), asked()],
  instructions,
  primary: { label: 'Create task' },
  secondary: { label: 'Try it first' },
  change: { label: 'Change something' },
  dismiss: { label: 'Not now' },
};

export const hint = 'opens in the browser';
export const fullRunLink = { label: 'Open the full run', href: 'https://example.com/run/1' };

export const reportRun: Extract<RunDetail, { kind: 'report' }> = {
  kind: 'report',
  heading: 'What the run reported',
  summary: '4 lines added to the page',
  sections: [
    { id: 'read', label: 'Read', items: [{ id: 'r', text: '18 messages, from yesterday at 08:30 to today at 08:30' }] },
    {
      id: 'changed',
      label: 'Changed',
      items: [
        { id: 'a', text: 'Added: the free trial lasts 14 days', href: 'https://example.com/page#a' },
        { id: 'b', text: 'Added: release notes go out on Thursday', href: 'https://example.com/page#b' },
      ],
    },
    { id: 'left', label: 'Left alone', items: [] },
    { id: 'unsure', label: 'Unsure about', items: [], emptyLabel: 'Nothing' },
  ],
  links: [{ label: 'Open the page', href: 'https://example.com/page' }, fullRunLink],
  recorded: { text: 'Recorded in the org today at 09:12', link: { label: 'Open the note' } },
};

export const quoteRun: RunDetail = {
  kind: 'quote',
  heading: 'What the run reported',
  summary: 'A message in another form',
  text: 'Done for today.\n<b>not bold</b> [not a link](https://example.com)',
  links: [fullRunLink],
};

export const run = (when: string, label: string, tone: RunRowProps['status']['tone'], detail: RunDetail): RunRowProps & { key: string } => ({
  key: when,
  when,
  status: { tone, label },
  run: detail,
  externalHint: hint,
});

export const sampleRuns = [
  run('Today, 08:30', 'Done', 'fine', reportRun),
  run('Mon 21 Dec, 08:30', 'Finished', 'unknown', { kind: 'closed', link: fullRunLink }),
  run('Fri 18 Dec, 08:30', 'Nothing to do', 'fine', { ...reportRun, summary: '9 messages read, nothing to add' }),
  run('Thu 17 Dec, 08:30', 'Failed', 'failed', { kind: 'closed', note: 'We could not read the report of this run.', link: fullRunLink }),
  run('Wed 16 Dec, 08:30', 'Not confirmed', 'unknown', {
    kind: 'closed',
    note: 'We cannot confirm it ran at 08:30.',
    link: { label: 'Check on Claude', href: 'https://example.com/task' },
  }),
  run('Tue 15 Dec, 08:30', 'Check this', 'action', { ...reportRun, summary: 'One line needs a look' }),
  run('Mon 14 Dec, 08:30', 'Stopped', 'stopped', { kind: 'closed', link: fullRunLink }),
];

import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Banner } from '../Banner/Banner';
import {
  actsAsYou, asked, instructions, knowsInstructions, knowsOrg, neverOrg, onClaude, onlyThese, orgRules, othersData, owner, planArgs, ready, requestsNote, revealNote,
  sharedWarning,
} from '../_internal/scheduled-story-data';
import { SchedulePlanCard } from './SchedulePlanCard';
import type { PlanGroup } from './SchedulePlanCard';

const meta: Meta<typeof SchedulePlanCard> = {
  title: 'Organisms/SchedulePlanCard',
  tags: ['autodocs'],
  component: SchedulePlanCard,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The summary of a scheduled task, and the one place it is approved. Once answered the app replaces the card with a `SystemLine`; the card has no resolved form of its own.',
      },
    },
  },
  args: planArgs,
  decorators: [(Story) => <div style={{ maxWidth: 'var(--size-chat-max)' }}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof SchedulePlanCard>;

const orgNotes = [requestsNote, revealNote, orgRules];
const orgGroups = [onClaude(knowsOrg), asked({ never: { value: neverOrg } }, orgNotes)];
const trialReason = 'Others use this page: try it first.';
// The line about others who write and see belongs to a task that writes where they are.
const knowsChosen = { ...knowsInstructions, detail: undefined };
const reportOnly = { updates: { value: 'Nothing: it only reports to you' } };
const noConnector = onClaude(knowsChosen, { value: "No connector, only Claude's own tools", lines: undefined });

export const Creates: Story = {};
export const OnlyInstructions: Story = {
  name: 'Only the instructions, chosen by you, with Change',
  args: { groups: [onClaude(knowsChosen), asked(reportOnly)] },
};
export const WholeOrg: Story = { name: 'Whole org', args: { groups: orgGroups } };
export const WholeOrgSwitched: Story = {
  name: 'Whole org, switched, with warning',
  args: { groups: [onClaude({ ...knowsOrg, warning: sharedWarning }), asked({ never: { value: neverOrg } }, orgNotes)] },
};
export const NoConnector: Story = {
  name: 'No connector',
  args: { groups: [{ ...noConnector, notes: [] }, asked(reportOnly)] },
};
export const TrialRequired: Story = {
  name: 'Trial required',
  args: { primary: { label: 'Try it first' }, secondary: undefined, blocked: { label: 'Create task', reason: trialReason } },
};
export const TrialDone: Story = { name: 'Trial done', args: {} };
export const Busy: Story = { args: { primary: { label: 'Create task', busy: true, busyLabel: 'Creating' } } };
export const BlockedByConnector: Story = {
  name: 'Blocked by a connector',
  args: {
    groups: [
      onClaude(undefined, {
        lines: [ready('chat', 'Team chat'), { id: 'docs', text: 'Documents', state: 'Nora does not have it', stateTone: 'action', action: { label: 'Ask Sam', accessibleName: 'Ask Sam about Documents' } }],
      }),
      asked(),
    ],
    primary: { label: 'Create task', blockedReason: 'Nora does not have Documents.' },
  },
};
export const NotConnected: Story = {
  name: 'Blocked: connector not connected',
  args: {
    groups: [
      onClaude(undefined, {
        lines: [ready('chat', 'Team chat'), { id: 'docs', text: 'Documents', state: 'Not connected on this account', stateTone: 'action', action: { label: 'Connect', accessibleName: 'Connect Documents' } }],
      }),
      asked(),
    ],
    primary: { label: 'Create task', blockedReason: 'Documents is not connected on this account.' },
  },
};
export const ChoiceNotMade: Story = {
  name: 'Blocked: choice not made',
  args: {
    groups: orgGroups,
    primary: { label: 'Create task', blockedReason: 'You have not yet chosen to share this org with Claude.', reasonAction: { label: 'Choose' } },
  },
};
export const TimePassed: Story = {
  name: 'Time passed',
  args: {
    title: 'Trial summary',
    groups: [
      {
        ...onClaude(),
        items: onClaude().items.map((item) => (item.id === 'when' ? { ...item, value: 'Once, today at 08:30, Rome time.' } : item)),
      },
      asked({ reads: { value: 'Messages in the channel "customer-questions" of the last seven days' } }),
    ],
    primary: { label: 'Create task', blockedReason: 'This time has already passed.' },
  },
};
// The task exists, or may exist: no button of the card, since a second press would create a duplicate, and nothing to change.
const noButtons = { primary: undefined, secondary: undefined, change: undefined, dismiss: undefined };
const existing = onClaude({ ...knowsInstructions, action: undefined });
export const CreatedUnchecked: Story = {
  name: 'Created but not checked',
  args: {
    ...noButtons,
    // "Can use" could not be matched, so it is not said to be set.
    groups: [{ ...existing, items: existing.items.filter((item) => item.id !== 'uses') }, asked()],
    banner: <Banner actionLabel="Check on Claude">Created, but we could not check its settings</Banner>,
  },
};
export const NoAnswer: Story = {
  name: 'No answer',
  args: {
    ...noButtons,
    groups: [existing, asked()],
    banner: (
      <Banner actionLabel="Check on Claude">We could not confirm that the task was created.</Banner>
    ),
  },
};
export const NotCreated: Story = {
  name: 'Not created',
  args: {
    banner: (
      <Banner tone="danger" role="alert" actionLabel="Try again">
        The task was not created: Claude did not accept the request.
      </Banner>
    ),
  },
};

const difference: PlanGroup[] = [
  {
    id: 'change',
    title: 'What changes',
    items: [
      { id: 'when', label: 'When', change: { nowLabel: 'Now', now: 'Every Monday at 09:00', newLabel: 'New', next: 'Every weekday at 09:00' } },
      { id: 'uses', label: 'Can use', change: { nowLabel: 'Now', now: 'Team chat', newLabel: 'New', next: 'Team chat, Documents' } },
    ],
    notes: [actsAsYou, othersData, requestsNote, onlyThese],
  },
];
export const Difference: Story = {
  name: 'Difference, with Approve the change',
  args: { groups: difference, primary: { label: 'Approve the change' }, secondary: undefined },
};

function Added() {
  const [who, setWho] = useState('sam');
  const [on, setOn] = useState<Record<string, boolean>>({ chat: true, docs: true, mail: true });
  const lines = [['chat', 'Team chat'], ['docs', 'Documents'], ['mail', 'Mail']].map(([id, text]) => ({
    ...ready(id!, text!),
    checkbox: { checked: on[id!]!, onChange: (checked: boolean) => setOn((all) => ({ ...all, [id!]: checked })) },
  }));
  const group = onClaude({ id: 'knows', label: 'Knows', value: 'The instructions you approved, not the org' }, { lines, warning: 'This task has 3 connectors. You can keep only the ones it needs.' });
  return (
    <SchedulePlanCard
      title="Morning press review"
      owner={{
        ...owner,
        name: who === 'sam' ? 'Sam (Chief of staff)' : 'Nora (Product)',
        avatar: who === 'sam' ? { kind: 'cos', initials: 'S' } : owner.avatar,
        select: { value: who, onChange: setWho, options: [{ value: 'sam', label: 'Sam (Chief of staff)' }, { value: 'nora', label: 'Nora (Product)' }] },
      }}
      groups={[group, { id: 'asked', title: 'What it is asked to do', items: [{ id: 'result', label: 'Result', value: 'A report, recorded in the org when you open it' }], notes: [requestsNote, onlyThese] }]}
      instructions={instructions}
      primary={{ label: 'Add to Aurora' }}
      change={{ label: 'Change something' }}
      dismiss={{ label: 'Not now' }}
    />
  );
}
export const AddedTask: Story = { name: 'Added, with owner Select and checkboxes', render: () => <Added /> };
export const OneTime: Story = {
  name: 'One-time',
  args: {
    title: 'Trial summary',
    groups: [
      {
        ...onClaude(),
        items: onClaude().items.map((item) => (item.id === 'when' ? { ...item, value: 'Once, tomorrow at 08:30, Rome time.' } : item)),
      },
      asked({ reads: { value: 'Messages in the channel "customer-questions" of the last seven days' } }),
    ],
  },
};
export const LastFallback: Story = {
  name: 'Last fallback: Copy and open Claude',
  args: {
    groups: [
      { id: 'plain', items: [{ id: 'runs', label: 'Runs on', value: 'Claude, even with this computer off' }, { id: 'knows', label: 'Knows', value: 'The instructions you approved, not the org' }] },
      // Nothing is set on Claude yet, so when, what it can use and the account are part of what is asked.
      {
        ...asked({}, [actsAsYou, othersData, requestsNote, onlyThese]),
        items: [...asked().items.filter((item) => item.id !== 'result'), ...onClaude().items.filter((item) => ['when', 'uses', 'account'].includes(item.id))],
      },
    ],
    primary: { label: 'Copy and open Claude' },
  },
};
export const NotLast: Story = { name: 'Not last (quiet primary)', args: { last: false } };
export const Narrow: Story = { decorators: [(Story) => <div style={{ maxWidth: 'calc(var(--space-96) * 3.5)' }}><Story /></div>] };
export const LongText: Story = {
  name: 'Long text (Italian length)',
  args: {
    title: 'Domande dei clienti raccolte dal canale di assistenza e riportate nella pagina delle domande frequenti',
    owner: { ...owner, label: 'Responsabile', note: 'Prepara le istruzioni, ti spiega il risultato, risolve i problemi.' },
    primary: { label: 'Provalo prima di crearlo' },
    secondary: undefined,
    blocked: { label: 'Crea il lavoro programmato', reason: 'Questa pagina è usata anche da altri: prima fai una prova.' },
    change: { label: 'Cambia qualcosa' },
    dismiss: { label: 'Non ora' },
  },
};
export const Arrives: Story = { name: 'Announced on arrival', args: { announcement: 'Summary ready: Customer questions' } };

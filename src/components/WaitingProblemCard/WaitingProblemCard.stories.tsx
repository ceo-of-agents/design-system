import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { WaitingCard } from '../WaitingCard/WaitingCard';
import { sampleLabels } from '../WaitingCard/sample';
import { WaitingList } from '../WaitingList/WaitingList';
import { fullRunLink, hint, owner } from '../_internal/scheduled-story-data';
import { WaitingProblemCard } from './WaitingProblemCard';
import type { WaitingProblemCardProps } from './WaitingProblemCard';

const openRun = { id: 'open-run', label: fullRunLink.label, externalHint: hint, onClick: () => undefined };
const runAgain = { id: 'run', label: 'Run again', onClick: () => undefined };
const dismiss = { label: 'Dismiss', onClick: () => undefined };
const avatar = { ...owner.avatar, name: owner.name };

const meta: Meta<typeof WaitingProblemCard> = {
  title: 'Organisms/WaitingProblemCard',
  tags: ['autodocs'],
  component: WaitingProblemCard,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A problem the app found with something that runs by itself, such as a scheduled task, shown in "Waiting on you". It has one or two named actions and Dismiss, and stays until it is handled. Use it when the app reports what went wrong. Use `WaitingCard` for a thing someone asks you to decide, approve or do, which has a kind, Reply and an undo window.',
      },
    },
  },
  args: {
    title: 'Customer questions: the last run failed',
    avatar,
    chipLabel: 'Scheduled',
    actions: [openRun, runAgain],
    dismiss,
  },
};
export default meta;
type Story = StoryObj<typeof WaitingProblemCard>;

const narrow = (Story: () => JSX.Element) => (
  <div style={{ maxWidth: 'var(--size-panel-side)' }}>
    <Story />
  </div>
);

/** The side panel as the app pads it, at its default width and wider (480 has no token yet). */
function Panels({ children }: { children: (wide: boolean) => ReactNode }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 'var(--space-16)' }}>
      {['var(--size-panel-side)', 480].map((width) => (
        <div
          key={width}
          data-panel
          style={{
            width,
            boxSizing: 'border-box',
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr)',
            gap: 'var(--space-16)',
            padding: 'var(--space-16) var(--space-12)',
            borderInlineStart: 'var(--border-width-hairline) solid var(--color-border-separator)',
            background: 'var(--color-bg-side)',
          }}
        >
          {children(width === 480)}
        </div>
      ))}
    </div>
  );
}

export const Failed: Story = { decorators: [narrow] };
export const FailedRepeatedly: Story = {
  args: {
    title: 'Customer questions: the last run failed',
    body: 'It failed three times in a row. You can pause it while you look into it.',
    actions: [openRun, { id: 'pause', label: 'Pause', onClick: () => undefined }],
  },
  decorators: [narrow],
};
export const OneAction: Story = {
  args: { title: 'Price watch: stopped, needs your OK', actions: [{ ...openRun, id: 'answer', label: 'Answer on Claude' }] },
  decorators: [narrow],
};
export const Paused: Story = {
  args: {
    title: 'Weekly summary: paused on Claude',
    actions: [
      { id: 'resume', label: 'Resume', onClick: () => undefined },
      { id: 'open', label: 'Open', onClick: () => undefined },
    ],
  },
  decorators: [narrow],
};
export const Busy: Story = {
  args: { ...FailedRepeatedly.args, actions: [openRun, { id: 'pause', label: 'Pause', busy: true, busyLabel: 'Pausing' }] },
  decorators: [narrow],
};

const long: WaitingProblemCardProps[] = [
  {
    title: 'Collect the questions customers asked about plans, refunds and invoices and add the new ones to the shared page: the last run failed',
    body: 'It could not reach https://example.com/a-very-long-address-that-has-to-wrap-anywhere-rather-than-leave-the-card.',
    avatar,
    chipLabel: 'Scheduled every weekday at half past eight, Rome time',
    actions: [
      { id: 'only', label: 'Use only the instructions', onClick: () => undefined },
      { id: 'run', label: 'Open the full run of this morning on Claude', externalHint: hint, onClick: () => undefined },
    ],
    dismiss,
  },
  {
    title: 'Riepilogo_settimanale_delle_domande_dei_clienti_e_delle_richieste_di_rimborso: l\'ultima volta non è riuscito',
    avatar,
    chipLabel: 'Programmati',
    actions: [
      { id: 'only', label: 'Usa soltanto le istruzioni approvate', onClick: () => undefined },
      { id: 'answer', label: 'Rispondi su Claude', externalHint: 'si apre nel browser', onClick: () => undefined },
    ],
    dismiss: { label: 'Ignora questo avviso', onClick: () => undefined },
  },
];
export const LongNames: Story = {
  parameters: { docs: { description: { story: 'The title is never cut. Long chips and button labels wrap inside the card, at the default panel width and wider.' } } },
  render: () => <Panels>{() => long.map((card) => <WaitingProblemCard key={card.title} compact {...card} />)}</Panels>,
};
export const Compact: Story = { args: { compact: true }, decorators: [narrow] };
export const NoAvatar: Story = { args: { avatar: undefined }, decorators: [narrow] };
export const Leaving: Story = {
  render: function Render(args) {
    const [leaving, setLeaving] = useState(false);
    return (
      <div style={{ maxWidth: 'var(--size-panel-side)', display: 'grid', gap: 'var(--space-12)' }}>
        <Button size="sm" onClick={() => setLeaving((on) => !on)}>
          {leaving ? 'Bring it back' : 'Let the card leave'}
        </Button>
        <WaitingProblemCard {...args} leaving={leaving} />
      </div>
    );
  },
};

function Panel({ title }: { title: string }) {
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const next = useRef<HTMLElement>(null);
  const count = leaving || gone ? 2 : 3;
  const waiting = { avatar, ageLabel: 'today', labels: sampleLabels, compact: true };
  return (
    <WaitingList title={title} count={count} countLabel={`${count} waiting on you`} focusViewLabel="Open focus view" onOpenFocusView={() => undefined} emptyLabel="Nothing waiting on you">
      <WaitingCard key="copy" {...waiting} kind="approve" kindLabel="Approve" title="Approve the launch copy" body="The draft of the launch note is ready for a last read." primary />
      {gone ? null : (
        <WaitingProblemCard
          key="problem"
          compact
          title="Customer questions: the last run failed"
          avatar={avatar}
          chipLabel="Scheduled"
          actions={[openRun, runAgain]}
          dismiss={{
            label: 'Dismiss',
            onClick: () => {
              setLeaving(true);
              // At once, not after the exit: the leaving card takes no more presses.
              next.current?.focus();
            },
          }}
          leaving={leaving}
          onLeft={() => setGone(true)}
        />
      )}
      <WaitingCard key="note" ref={next} tabIndex={-1} {...waiting} kind="task" kindLabel="Your task" title="Send the weekly note" />
    </WaitingList>
  );
}
export const InPanel: Story = {
  parameters: { docs: { description: { story: 'Between two `WaitingCard`s in a real `WaitingList`. Dismiss moves focus to the next card at once, lets the card leave, and the count moves once.' } } },
  // Two sections in one page need two names.
  render: () => <Panels>{(wide) => <Panel title={wide ? 'Waiting on you, wider panel' : 'Waiting on you'} />}</Panels>,
};

import { useState } from 'react';
import type { ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { DepartmentList, DepartmentRow } from '../DepartmentRow/DepartmentRow';
import { DispatchList } from '../DispatchIndicator/DispatchIndicator';
import { WaitingCard } from '../WaitingCard/WaitingCard';
import { WaitingList } from '../WaitingList/WaitingList';
import { sampleLabels } from '../WaitingCard/sample';
import { AppShell } from './AppShell';

const meta: Meta<typeof AppShell> = {
  title: 'Organisms/AppShell/Resizable',
  component: AppShell,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'With `sideResize` the person sets the width of the side panel. The window can take space from the panel, never from the chat below its floor, and never changes the stored width. From 400 px of content the panel shows task lines on two lines and six lines of a waiting card.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof AppShell>;

const long =
  'The draft of the price page is ready. It compares the two plans line by line, keeps the monthly price on top and moves the yearly discount under the button. Read it through once before it goes out, above all the part about refunds and the dates when a change of plan takes effect.';

const content = (
  <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 'var(--space-16)', padding: 'var(--space-16) var(--space-12)' }}>
    <WaitingCard compact kind="approve" kindLabel="Approve" title="Publish the price page" body={long} ageLabel="today" labels={sampleLabels} />
    <DepartmentList label="Departments">
      <DepartmentRow name="Robin" role="Product and customer support" scheduleLabel="Scheduled: Robin" onSchedule={() => {}} skillsLabel="Skills: Robin" onSkills={() => {}} chatLabel="Chat: Robin" onChat={() => {}} />
      <DepartmentRow name="Sam" role="Engineering" working workingLabel="Working" scheduleLabel="Scheduled: Sam" onSchedule={() => {}} skillsLabel="Skills: Sam" onSkills={() => {}} chatLabel="Chat: Sam" onChat={() => {}} />
    </DepartmentList>
    <DispatchList
      label="Tasks"
      items={[
        { id: '1', state: 'working', stateLabel: 'Working', description: 'Compare the last three invoices with the orders and list every difference', time: '12 min' },
        { id: '2', state: 'done', stateLabel: 'Done', description: 'Tidy the release notes', time: '1 h' },
      ]}
    />
  </div>
);

const block = (name: string) => <div style={{ padding: 'var(--space-16)', color: 'var(--color-text-muted)', font: 'var(--font-small)' }}>{name}</div>;

const options = [
  { key: 'A', label: 'Publish it today with the yearly discount under the button' },
  { key: 'B', label: 'Wait for the review of the refund terms' },
  { key: 'C', label: 'Cancel' },
];

const narrow = (
  <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 'var(--space-16)', padding: 'var(--space-16) var(--space-12)' }}>
    <WaitingList title="Waiting on you for an answer today" count={2} countLabel="2 waiting on you" focusViewLabel="Open focus view" onOpenFocusView={() => {}} emptyLabel="Nothing waiting on you">
      <WaitingCard compact kind="decide" kindLabel="Decide" urgency="high" urgencyLabel="High" title="When does the price page go out?" options={options} ageLabel="today" labels={sampleLabels} />
      <WaitingCard compact kind="approve" kindLabel="Approve" title="Send the invoice" ageLabel="1 day overdue" overdue labels={{ ...sampleLabels, approve: 'Approve and send to the accountant now', decline: 'Decline' }} />
    </WaitingList>
  </div>
);

function Shell({ initial = null, timeline = false, side = content }: { initial?: number | null; timeline?: boolean; side?: ReactNode }) {
  const [width, setWidth] = useState(initial);
  return (
    <div style={{ height: 'var(--size-viewport)', maxHeight: '100vh' }}>
      <AppShell
        rail={<div style={{ height: '100%', background: 'var(--color-bg-side)' }} />}
        topBar={<header style={{ height: 'var(--size-topbar)' }}>{block('Top bar')}</header>}
        timeline={timeline ? <div style={{ width: 'var(--size-timeline-panel)', background: 'var(--color-bg-raised)' }}>{block('Timeline')}</div> : undefined}
        timelineMode={timeline ? 'docked' : 'auto'}
        timelineOpen={timeline}
        side={side}
        sideOpen
        sideLabel="Side panel"
        sideResize={{
          width,
          label: 'Side panel width',
          valueText: (px) => `${px} pixels`,
          hint: 'Drag to change the width. Double click to reset it.',
          onCommit: setWidth,
        }}
      >
        {block('Centre column')}
      </AppShell>
    </div>
  );
}

export const Default: Story = { render: () => <Shell /> };
export const Minimum: Story = { render: () => <Shell initial={256} /> };
export const Maximum: Story = { render: () => <Shell initial={480} /> };
/** The range shrinks so the chat keeps its width beside the docked timeline (needs a window of 1440 or more). */
export const TimelineDocked: Story = { render: () => <Shell initial={480} timeline /> };
/** Over 400 px of content: two-line tasks and six lines of card text. */
export const WideContent: Story = { render: () => <Shell initial={440} /> };
/** At the minimum: long option and action labels wrap inside the card, and a cut heading has a tooltip. */
export const NarrowCards: Story = { render: () => <Shell initial={256} side={narrow} /> };

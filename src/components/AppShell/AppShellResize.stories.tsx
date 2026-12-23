import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { DepartmentList, DepartmentRow } from '../DepartmentRow/DepartmentRow';
import { DispatchList } from '../DispatchIndicator/DispatchIndicator';
import { WaitingCard } from '../WaitingCard/WaitingCard';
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
      <DepartmentRow name="Robin" role="Product and customer support" chatLabel="Chat" onChat={() => {}} />
      <DepartmentRow name="Sam" role="Engineering" working workingLabel="Working" />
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

function Shell({ initial = null, timeline = false }: { initial?: number | null; timeline?: boolean }) {
  const [width, setWidth] = useState(initial);
  return (
    <div style={{ height: 'var(--size-viewport)', maxHeight: '100vh' }}>
      <AppShell
        rail={<div style={{ height: '100%', background: 'var(--color-bg-side)' }} />}
        topBar={<header style={{ height: 'var(--size-topbar)' }}>{block('Top bar')}</header>}
        timeline={timeline ? <div style={{ width: 'var(--size-timeline-panel)', background: 'var(--color-bg-raised)' }}>{block('Timeline')}</div> : undefined}
        timelineMode={timeline ? 'docked' : 'auto'}
        timelineOpen={timeline}
        side={content}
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

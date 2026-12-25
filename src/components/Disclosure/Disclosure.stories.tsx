import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { StateGrid } from '../_internal/controls-story-kit';
import { ForceState } from '../_internal/overlay-story-kit';
import { Disclosure } from './Disclosure';

const meta: Meta<typeof Disclosure> = {
  title: 'Components/Disclosure',
  tags: ['autodocs'],
  component: Disclosure,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A quiet show and hide on the native details and summary. A 16 px chevron points right when closed and down when open, turning over the fold duration, while the content opens and closes by its height (fold, move); with reduced motion both are instant. The summary has the focus ring; Enter and Space open it. A description adds a second muted line and keeps the chevron on the first; locked cannot be opened. Use it for detail the person does not need at first, such as logs or the command behind a step.',
      },
    },
  },
  args: { label: 'Show details', children: 'The command ran in the folder you chose and finished without errors.' },
};
export default meta;
type Story = StoryObj<typeof Disclosure>;

export const Playground: Story = {};
export const Open: Story = { args: { open: true } };

const states = ['closed', 'open', 'hover', 'focus-visible'] as const;
type State = (typeof states)[number];

function cell(state: State) {
  const node = (
    <Disclosure label="Show details" open={state === 'open' ? true : undefined}>
      The command ran in the folder you chose.
    </Disclosure>
  );
  if (state === 'hover') return <ForceState state="hover" target="summary">{node}</ForceState>;
  if (state === 'focus-visible') return <ForceState state="focus" target="summary">{node}</ForceState>;
  return node;
}

export const StateGridStory: Story = {
  name: 'State grid',
  render: () => <StateGrid states={states} rows={[{ label: 'Disclosure', render: (s: State) => cell(s) }]} />,
};

const narrow = { maxWidth: 'var(--size-panel-side)' } as const;

export const WithDescription: Story = {
  name: 'With a description',
  args: { label: 'Check the pricing page', description: 'From Robin (Marketing), since 12 December' },
};

export const WrappingLabel: Story = {
  name: 'Description and a wrapping label',
  render: () => (
    <div style={narrow}>
      <Disclosure label="Collect every question customers keep asking about delivery times in one list" description="From Lee (Support), since 8 December" open>
        The chevron stays on the first line.
      </Disclosure>
    </div>
  ),
};

export const LockedClosed: Story = {
  name: 'Locked, closed',
  render: () => (
    <div style={narrow}>
      <Disclosure locked label="Check the pricing page" description="No longer set aside">
        Never shown.
      </Disclosure>
      <Disclosure label="Answer the delivery questions" description="From Lee (Support), since 8 December">
        The first answers are written.
      </Disclosure>
    </div>
  ),
};

function LockWhileOpen() {
  const [locked, setLocked] = useState(false);
  return (
    <div style={{ ...narrow, display: 'grid', justifyItems: 'start', gap: 'var(--space-16)' }}>
      <Button size="sm" onClick={() => setLocked((now) => !now)}>
        {locked ? 'Unlock' : 'Lock'}
      </Button>
      <Disclosure locked={locked} open label="Check the pricing page" description={locked ? 'No longer set aside' : 'From Robin (Marketing), since 12 December'}>
        Lock it while open: it stays open until you close it, then it does not open again.
      </Disclosure>
    </div>
  );
}

export const LockedWhileOpen: Story = { name: 'Locked while open (interactive)', render: () => <LockWhileOpen /> };

export const LongText: Story = {
  name: 'Long text',
  render: () => (
    <div style={narrow}>
      <Disclosure
        open
        label="Areallylongwordwithoutanyspacesthatmustbreakinsidethecolumninsteadofwideningit"
        description="From the department that looks after onboarding, long term partnerships and customer research, since 12 December of last year"
      >
        The command ran in the folder you chose and finished without errors, after it read every file it needed, one at a time, and wrote a short report at the end.
      </Disclosure>
    </div>
  ),
};

import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { Disclosure } from '../Disclosure/Disclosure';
import { StateGrid } from '../_internal/controls-story-kit';
import { ForceState } from '../_internal/overlay-story-kit';
import type { ForcedState } from '../_internal/overlay-story-kit';
import { Banner } from './Banner';
import type { BannerTone } from './Banner';

const meta: Meta<typeof Banner> = {
  title: 'Molecules/Banner',
  tags: ['autodocs'],
  component: Banner,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'An inline message in its container: an icon, the text and one quiet small button that is the fix. Warning (default) is a prerequisite, danger a failure, neutral a notice. It fills its container and never floats, and status is never colour alone: the icon repeats it. A banner inserted while the person is in the view is `role="alert"`; one present on load is `role="status"`. Never use it for success (that is a toast), and show only the most urgent one.',
      },
    },
  },
  args: { tone: 'warning', actionLabel: 'Check again', children: 'Work is paused until this is fixed.', role: 'status' },
  argTypes: { tone: { control: 'inline-radio', options: ['warning', 'danger', 'neutral'] }, role: { control: 'inline-radio', options: ['status', 'alert'] } },
};
export default meta;
type Story = StoryObj<typeof Banner>;

export const Playground: Story = {};

const tones: Array<{ tone: BannerTone; text: string; action: string }> = [
  { tone: 'warning', text: 'Work is paused until this is fixed.', action: 'Check again' },
  { tone: 'danger', text: 'Sync failed. Your changes are not saved.', action: 'Try again' },
  { tone: 'neutral', text: '3 handoff notes are waiting.', action: 'Ask' },
];
const firstStates = ['default', 'action hover', 'action pressed'] as const;
const secondStates = ['action focus-visible', 'action loading'] as const;
type State = (typeof firstStates)[number] | (typeof secondStates)[number];
const forced: Partial<Record<State, ForcedState>> = { 'action hover': 'hover', 'action pressed': 'pressed', 'action focus-visible': 'focus' };

function cell(row: (typeof tones)[number], state: State) {
  const banner = (
    <Banner tone={row.tone} actionLabel={row.action} actionBusy={state === 'action loading'}>
      {row.text}
    </Banner>
  );
  const force = forced[state];
  return (
    <div style={{ width: 'var(--size-popover)' }}>{force ? <ForceState state={force}>{banner}</ForceState> : banner}</div>
  );
}

function Grid() {
  return (
    <div style={{ display: 'grid', gap: 'var(--space-16)' }}>
      <StateGrid states={firstStates} rows={tones.map((row) => ({ label: row.tone, render: (s: State) => cell(row, s) }))} />
      <StateGrid states={secondStates} rows={tones.map((row) => ({ label: row.tone, render: (s: State) => cell(row, s) }))} />
    </div>
  );
}

/** A title and a two-line description: the icon sits on the title line. */
export const TitleAndDescription: Story = {
  name: 'Title and description',
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-16)', width: 'var(--size-popover)' }}>
      <Banner tone="warning" heading="Work is paused" actionLabel="Check again">
        The connection to your machine was lost, so new work cannot start until it is back. Check that the app is running.
      </Banner>
      <Banner tone="danger" heading="Sync failed" actionLabel="Try again">
        Your changes are not saved. The server did not answer, so nothing was sent and nothing was lost on this machine.
      </Banner>
    </div>
  ),
};

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

export const InContainer: Story = {
  name: 'Fills its container (sits under the top bar)',
  render: () => (
    <div style={{ maxWidth: 'var(--size-measure)' }}>
      <Banner role="alert" actionLabel="Check again">
        Node is missing, so work cannot start. Install it, then check again.
      </Banner>
    </div>
  ),
};

export const TwoActions: Story = {
  name: 'Two actions (quiet, then primary)',
  render: () => (
    <div style={{ maxWidth: 'var(--size-measure)', display: 'grid', gap: 'var(--space-8)' }}>
      <Banner actionLabel="Check again" primaryLabel="Install Node">
        Node is missing, so work cannot start.
      </Banner>
      <Banner tone="danger" role="alert" actionLabel="Later" primaryLabel="Try again" primaryBusy>
        Sync failed. Your changes are not saved.
      </Banner>
      <Banner tone="neutral" actionLabel="Dismiss" primaryLabel="Open the inbox">
        3 handoff notes are waiting.
      </Banner>
    </div>
  ),
};

const skillsText = 'Two skills changed outside the app. Review them before the next session.';

/**
 * A title, a description and up to two quiet small buttons. The icon and the buttons sit on the title line, centred on
 * it. Below `size.chat.min` (560), or when the title would wrap beside the buttons, the buttons take their own row under
 * the text, aligned with the start of the title.
 */
export const TitledWithActionsWide: Story = {
  name: 'Titled with actions (wide)',
  render: () => (
    <div style={{ width: 'var(--size-chat-min)' }}>
      <Banner heading="Skills need attention" actionLabel="Review" secondaryLabel="Dismiss">
        {skillsText}
      </Banner>
    </div>
  ),
};

export const TitledWithActionsNarrow: Story = {
  name: 'Titled with actions (narrow)',
  render: () => (
    <div style={{ width: 'var(--size-popover)' }}>
      <Banner heading="Skills need attention" actionLabel="Review" secondaryLabel="Dismiss">
        {skillsText}
      </Banner>
    </div>
  ),
};

export const TitledTitleWraps: Story = {
  name: 'Titled with actions (long title)',
  render: () => (
    <div style={{ width: 'var(--size-chat-min)' }}>
      <Banner tone="danger" heading="Sync failed because the connection to your machine was lost twice in a row" actionLabel="Try again" secondaryLabel="Dismiss">
        Your changes are not saved.
      </Banner>
    </div>
  ),
};

// About the content column of a 960 px window; there is no token for it.
const narrowColumn = 490;
const narrowStack = { display: 'grid', gap: 'var(--space-8)', maxWidth: narrowColumn } as const;

const exportError = (
  <Disclosure label="Show details">
    <p style={{ margin: 0 }}>The server closed the connection before the file was complete.</p>
  </Disclosure>
);

/** Under `size.chat.min`, one button sits under the text too, spaced like two: 8 px below the text, 12 px above the detail. */
export const DetailsAndOneActionNarrow: Story = {
  name: 'Details and one action (narrow)',
  render: () => (
    <div style={narrowStack}>
      <Banner tone="danger" actionLabel="Try again" details={exportError}>
        The export stopped before it finished. Nothing was changed.
      </Banner>
      <Banner tone="danger" heading="Export failed" actionLabel="Try again" details={exportError}>
        The export stopped before it finished. Nothing was changed.
      </Banner>
    </div>
  ),
};

/** Under `size.chat.min`, two buttons sit under the text, with the detail after them, with or without a title. */
export const DetailsAndTwoActionsNarrow: Story = {
  name: 'Details and two actions (narrow)',
  render: () => (
    <div style={narrowStack}>
      <Banner tone="danger" actionLabel="Dismiss" primaryLabel="Try again" details={exportError}>
        The export stopped before it finished. Nothing was changed.
      </Banner>
      <Banner tone="danger" heading="Export failed" actionLabel="Dismiss" primaryLabel="Try again" details={exportError}>
        The export stopped before it finished. Nothing was changed.
      </Banner>
    </div>
  ),
};

/** Under `size.chat.min`, two buttons sit under the text whatever its length. */
export const TwoActionsNarrow: Story = {
  name: 'Two actions (narrow)',
  render: () => (
    <div style={narrowStack}>
      <Banner actionLabel="Keep this copy" primaryLabel="Refresh now">
        The list of saved reports could not be refreshed, so some of them may be out of date. Refresh it now, or keep working with the copy on this computer.
      </Banner>
      <Banner tone="neutral" actionLabel="Later" primaryLabel="Restart">
        A new version is ready.
      </Banner>
      <Banner heading="Reports are out of date" actionLabel="Later" primaryLabel="Refresh now">
        The last refresh did not finish.
      </Banner>
    </div>
  ),
};

function PresenceDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-12)' }}>
      <Button size="sm" onClick={() => setOpen(!open)}>{open ? 'Hide the banner' : 'Show the banner'}</Button>
      <Banner open={open} actionLabel="Check again">Work is paused until this is fixed.</Banner>
      <p style={{ margin: 0 }}>The text below follows the banner as its height opens and closes.</p>
    </div>
  );
}

export const Presence: Story = {
  name: 'Opens and closes',
  parameters: { docs: { description: { story: 'It enters by opening its height (fold) while it fades in; on leaving it fades out (fast) and then its height closes (fold). Reduced motion: it appears and goes at once.' } } },
  render: () => <PresenceDemo />,
};

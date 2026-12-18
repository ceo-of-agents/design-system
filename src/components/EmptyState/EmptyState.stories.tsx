import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { StateGrid } from '../_internal/controls-story-kit';
import { Button } from '../Button/Button';
import { EmptyState } from './EmptyState';

const meta: Meta<typeof EmptyState> = {
  title: 'Molecules/Empty state',
  tags: ['autodocs'],
  component: EmptyState,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'What a view says when it has nothing to show: what is missing, then one next step. Five forms: `panel` (title only), `icon` (a neutral check on a soft disc: calm is the success state, never green), `full` (title, body, one Button), `error` (a danger icon, a fix) and `thread` (the start of a chat: a `title` type title and three quiet suggestion buttons). No illustrations. It is not a live region on first paint; set `announce` only when a list became empty because the person cleared it.',
      },
    },
  },
  args: { variant: 'full', title: 'No departments yet', body: 'Add a department to give the assistant a team.', actionLabel: 'Add department' },
  argTypes: { variant: { control: 'inline-radio', options: ['panel', 'icon', 'full', 'error', 'thread'] } },
};
export default meta;
type Story = StoryObj<typeof EmptyState>;

export const Playground: Story = {};

function ReplayDemo() {
  const [run, setRun] = useState(0);
  return (
    <div style={{ display: 'grid', gap: 'var(--space-12)', width: 'var(--size-popover)' }}>
      <Button onClick={() => setRun(run + 1)}>Replay the arrival</Button>
      <EmptyState key={run} variant="icon" title="Nothing waiting on you" />
    </div>
  );
}

export const FadesIn: Story = {
  name: 'Fades in (replay)',
  parameters: { docs: { description: { story: 'The empty state fades in once (200 ms) after the last row has left; a one-frame fade with reduced motion.' } } },
  render: () => <ReplayDemo />,
};

function Grid() {
  const cell = { width: 'var(--size-popover)' } as const;
  return (
    <>
      <StateGrid
        states={['panel', 'icon', 'full'] as const}
        rows={[
          {
            label: 'Neutral',
            render: (s: string) => (
              <div style={cell}>
                {s === 'panel' ? <EmptyState title="No departments yet." /> : null}
                {s === 'icon' ? <EmptyState variant="icon" title="Nothing waiting on you" /> : null}
                {s === 'full' ? (
                  <EmptyState variant="full" title="No org chart yet" body="Add a department to give the assistant a team." actionLabel="Add department" />
                ) : null}
              </div>
            ),
          },
        ]}
      />
      <StateGrid
        states={['error', 'thread start'] as const}
        rows={[
          {
            label: 'Fix and suggestions',
            render: (s: string) => (
              <div style={cell}>
                {s === 'error' ? (
                  <EmptyState variant="error" title="Could not read the settings file." body="Check the file, then try again." actionLabel="Ask the assistant to fix it" />
                ) : (
                  <EmptyState
                    variant="thread"
                    title="Start with a question for Sam"
                    suggestionsLabel="Suggestions"
                    suggestions={['What is blocked?', 'Summarise today', 'Plan next week']}
                  />
                )}
              </div>
            ),
          },
        ]}
      />
    </>
  );
}

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

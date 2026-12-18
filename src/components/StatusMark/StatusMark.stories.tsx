import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { StateGrid } from '../_internal/controls-story-kit';
import { Button } from '../Button/Button';
import { StatusMark } from './StatusMark';
import type { StatusTone } from './StatusMark';

const meta: Meta<typeof StatusMark> = {
  title: 'Components/StatusMark',
  tags: ['autodocs'],
  component: StatusMark,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A 12 px mark and a word. Done is the only place green appears; Needs action is amber and Failed red, each with an alert icon and a label in the same colour; Working is the one teal mark. Health is quiet: a muted check when everything is fine, the spinner while syncing, and an alert icon with a label when there is a problem. Never a bare green dot. The word always shows: colour is never the only cue. Motion: Working breathes like the live dot (a steady dot, a teal halo, the shared 1600 ms rhythm); a done check pops once; Failed and Needs action only fade in, never pop or shake; a change of state crossfades. With reduced motion the marks are steady and the changes are a one-frame fade.',
      },
    },
  },
  args: { tone: 'done', children: 'Done' },
  argTypes: { tone: { control: 'inline-radio', options: ['done', 'working', 'waiting', 'action', 'failed', 'fine', 'syncing', 'live', 'stopped', 'unknown'] } },
};
export default meta;
type Story = StoryObj<typeof StatusMark>;

export const Playground: Story = {};

const rows: Array<[string, StatusTone, string]> = [
  ['Done', 'done', 'Done'],
  ['Working', 'working', 'Working'],
  ['Working, live line (32 x 12)', 'live', 'Reading notes.md'],
  ['Waiting', 'waiting', 'Waiting'],
  ['Needs action', 'action', 'Needs action'],
  ['Failed', 'failed', 'Failed'],
  ['Stopped (neutral square)', 'stopped', 'Stopped'],
  ['Unknown (neutral question mark)', 'unknown', 'Unknown'],
  ['Health, fine', 'fine', 'hq OK'],
  ['Health, syncing', 'syncing', 'Syncing'],
  ['Health, warning', 'action', 'Needs sync'],
  ['Health, danger', 'failed', 'Problem'],
];

function Grid() {
  return (
    <StateGrid
      states={['default'] as const}
      rows={rows.map(([label, tone, text]) => ({ label, render: () => <StatusMark tone={tone}>{text}</StatusMark> }))}
    />
  );
}

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

function ReplayDemo() {
  const [run, setRun] = useState(0);
  const [tone, setTone] = useState<StatusTone>('working');
  return (
    <div style={{ display: 'flex', gap: 'var(--space-16)', alignItems: 'center' }}>
      <StatusMark key={tone === 'done' ? `done-${run}` : tone} tone={tone}>{tone === 'done' ? 'Done' : tone === 'failed' ? 'Failed' : 'Working'}</StatusMark>
      <Button onClick={() => { setTone('working'); }}>Working</Button>
      <Button onClick={() => { setTone('done'); setRun(run + 1); }}>Done (replays the pop)</Button>
      <Button onClick={() => { setTone('failed'); }}>Failed (fade only)</Button>
    </div>
  );
}

export const ChangeOfState: Story = {
  name: 'Change of state (replay)',
  parameters: {
    docs: { description: { story: 'Working breathes. Done: the check pops once. Failed: the mark only fades in, it never pops or shakes. Press a button again to replay.' } },
  },
  render: () => <ReplayDemo />,
};

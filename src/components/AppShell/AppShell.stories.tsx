import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid } from '../_internal/controls-story-kit';
import { AppShell } from './AppShell';
import type { AppShellProps } from './AppShell';

const meta: Meta<typeof AppShell> = {
  title: 'Organisms/AppShell',
  tags: ['autodocs'],
  component: AppShell,
  globals: { theme: 'dark' },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The window layout: org rail, then the top bar over the org body (timeline slot, centre column, side panel). The window minimum is the only breakpoint; the regions adapt to their own width. The timeline docks only when the centre column keeps its minimum width, else it overlays the chat. It owns the polite status regions for the waiting count (debounced), the turn phase and dispatch. Slots are placeholders here: real rails, bars and panels come from their own organisms.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof AppShell>;

const box = (name: string) => <div style={{ padding: 'var(--space-16)', color: 'var(--color-text-muted)', font: 'var(--font-small)' }}>{name}</div>;
const frame = { height: 'var(--size-modal-sm)', width: '100%' } as const;
const slots = {
  rail: <div style={{ height: '100%', background: 'var(--color-bg-side)' }} />,
  topBar: <header style={{ height: 'var(--size-topbar)', borderBottom: 'var(--border-width-hairline) solid var(--color-border-separator)' }}>{box('Top bar')}</header>,
  timeline: <div style={{ width: 'var(--size-timeline-panel)', background: 'var(--color-bg-raised)' }}>{box('Timeline')}</div>,
  side: box('Side panel'),
};

function Shell(props: Partial<AppShellProps>) {
  return (
    <div style={frame}>
      <AppShell {...slots} announcements={{ waiting: '3 waiting on you' }} {...props}>
        {box('Centre column')}
      </AppShell>
    </div>
  );
}

export const Default: Story = { render: () => <Shell sideOpen /> };

export const States: Story = {
  render: () => (
    <StateGrid
      states={['layout'] as const}
      rows={[
        { label: 'side panel open', render: () => <Shell sideOpen /> },
        { label: 'side panel closed', render: () => <Shell /> },
        { label: 'timeline docked', render: () => <Shell timelineOpen timelineMode="docked" /> },
        { label: 'timeline overlays', render: () => <Shell timelineOpen timelineMode="overlay" /> },
      ]}
    />
  ),
};

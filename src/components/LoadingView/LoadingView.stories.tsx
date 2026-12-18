import type { Meta, StoryObj } from '@storybook/react';
import { LoadingView } from './LoadingView';
import type { LoadingLayout } from './LoadingView';

const meta: Meta<typeof LoadingView> = {
  title: 'Organisms/LoadingView',
  tags: ['autodocs'],
  component: LoadingView,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Skeleton shapes with the dimensions of the real layout, so nothing jumps when content lands. Full views load with skeletons, never a Spinner. A failed load becomes a danger banner or the error empty state with a retry.',
      },
    },
  },
  args: { layout: 'rows', label: 'Loading…' },
};
export default meta;
type Story = StoryObj<typeof LoadingView>;

export const Rows: Story = {};

const layouts: LoadingLayout[] = ['side-panel', 'thread', 'org-chart', 'rows'];
export const Layouts: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-24)' }}>
      {layouts.map((layout) => (
        <div key={layout}>
          <p>{layout}</p>
          <LoadingView layout={layout} label="Loading…" />
        </div>
      ))}
    </div>
  ),
};

// The app-start view fills the window: the mark has room above it and shares the left edge of the bars, never against the top edge.
export const WithMark: Story = {
  name: 'With the logo mark (first load)',
  parameters: { layout: 'fullscreen' },
  args: { layout: 'rows', showMark: true },
  render: (args) => (
    <div
      style={{
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: 'var(--space-48) var(--space-24)',
      }}
    >
      <div style={{ width: '100%', maxWidth: 'var(--size-chat-max)' }}>
        <LoadingView {...args} />
      </div>
    </div>
  ),
};

// Nothing is drawn for the first 600 ms, so a fast load never flashes a skeleton. Reload the story to see it.
export const Delayed: Story = {
  args: { layout: 'rows', delayMs: 600 },
};

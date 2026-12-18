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

export const WithMark: Story = { name: 'With the logo mark (first load)', args: { layout: 'rows', showMark: true } };

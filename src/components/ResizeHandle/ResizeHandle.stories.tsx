import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid } from '../_internal/controls-story-kit';
import { ResizeHandle } from './ResizeHandle';

const meta: Meta<typeof ResizeHandle> = {
  title: 'Molecules/ResizeHandle',
  tags: ['autodocs'],
  component: ResizeHandle,
  parameters: {
    docs: {
      description: {
        component:
          'The edge between a main area and the panel on its right. Drag it, double click to reset it, or focus it and use Left, Right (Shift for larger steps), Home, End and Enter. Its 12 px hit area lies over the panel’s left padding, beside the scrollbar of the main area. `AppShell` draws it when given `sideResize`.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof ResizeHandle>;

const states = ['rest', 'hover', 'focus', 'dragging'] as const;

const Frame = ({ value = 300, state = 'rest' }: { value?: number; state?: (typeof states)[number] }) => (
  <div style={{ display: 'flex', height: 'var(--size-node-width)', width: 'var(--size-node-width)' }}>
    <div style={{ flex: 1, background: 'var(--color-bg-page)' }} />
    <ResizeHandle
      className={state === 'rest' ? undefined : `is-${state}`}
      label="Side panel width"
      valueText={(px) => `${px} pixels`}
      value={value}
      min={256}
      max={480}
      defaultValue={300}
      controls="story-panel"
      hint="Drag to change the width. Double click to reset it."
      onCommit={() => {}}
    />
    <div style={{ flex: 1, borderLeft: 'var(--border-width-hairline) solid var(--color-border-separator)', background: 'var(--color-bg-side)' }} />
  </div>
);

export const States: Story = {
  render: () => (
    <StateGrid
      states={states}
      rows={[
        { label: 'between the limits', render: (state) => <Frame state={state} /> },
        { label: 'at the maximum (e-resize)', render: (state) => <Frame state={state} value={480} /> },
        { label: 'at the minimum (w-resize)', render: (state) => <Frame state={state} value={256} /> },
      ]}
    />
  ),
};

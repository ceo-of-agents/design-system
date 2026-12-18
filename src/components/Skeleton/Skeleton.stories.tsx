import type { Meta, StoryObj } from '@storybook/react';
import { Skeleton, SkeletonGroup } from './Skeleton';

const meta: Meta<typeof Skeleton> = {
  title: 'Components/Skeleton',
  tags: ['autodocs'],
  component: Skeleton,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: 'A placeholder on the soft fill while content loads. A band in the hover fill sweeps across it once per live loop (1600 ms, move curve), on the one phase shared by every live element; only the band moves, never the shape or its opacity. With reduced motion it is static.',
      },
    },
  },
  args: { variant: 'line', width: 'var(--size-popover)' },
  argTypes: { variant: { control: 'inline-radio', options: ['line', 'title', 'block', 'circle'] } },
};
export default meta;
type Story = StoryObj<typeof Skeleton>;

export const Playground: Story = {};

function Grid() {
  return (
    <SkeletonGroup label="Loading a waiting item" style={{ display: 'grid', gap: 'var(--space-12)', width: 'var(--size-popover)' }}>
      <Skeleton variant="title" width="50%" />
      <Skeleton variant="line" />
      <Skeleton variant="line" width="80%" />
      <Skeleton variant="block" height="var(--size-avatar-96)" />
      <div style={{ display: 'flex', gap: 'var(--space-12)', alignItems: 'center' }}>
        <Skeleton variant="circle" />
        <div style={{ display: 'grid', gap: 'var(--space-8)', flex: 1 }}>
          <Skeleton variant="line" width="60%" />
          <Skeleton variant="line" width="40%" />
        </div>
      </div>
    </SkeletonGroup>
  );
}

export const Variants: Story = { render: () => <Grid /> };

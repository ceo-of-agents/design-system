import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid } from '../_internal/controls-story-kit';
import { ProgressBar } from './ProgressBar';

const meta: Meta<typeof ProgressBar> = {
  title: 'Components/ProgressBar',
  tags: ['autodocs'],
  component: ProgressBar,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A thin capsule track with an ink bar. The bar is always ink and always has a real value: there is no indeterminate bar. It grows with the `draw` curve when the value changes and jumps under reduced motion. `drain` is the undo window: it empties linearly over the undo window (`drainMs`, default four seconds) after an approval, also under reduced motion.',
      },
    },
  },
  args: { label: 'Uploading report.pdf', value: 40 },
  argTypes: { value: { control: { type: 'range', min: 0, max: 100, step: 1 } } },
};
export default meta;
type Story = StoryObj<typeof ProgressBar>;

export const Playground: Story = {};

function Grid() {
  return (
    <StateGrid
      states={['default'] as const}
      rows={[
        { label: '0%', render: () => <div style={{ width: 'var(--size-popover)' }}><ProgressBar label="Uploading" value={0} /></div> },
        { label: '40%', render: () => <div style={{ width: 'var(--size-popover)' }}><ProgressBar label="Uploading" value={40} /></div> },
        { label: '100%', render: () => <div style={{ width: 'var(--size-popover)' }}><ProgressBar label="Uploading" value={100} /></div> },
      ]}
    />
  );
}

export const UndoWindow: Story = {
  args: { label: 'Undo approval', value: 100, drain: true },
  decorators: [(Story: () => JSX.Element) => <div style={{ width: 'var(--size-popover)' }}><Story /></div>],
};

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

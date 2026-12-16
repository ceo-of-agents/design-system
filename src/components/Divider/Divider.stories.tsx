import type { Meta, StoryObj } from '@storybook/react';
import { ThemeSplit } from '../_internal/controls-story-kit';
import { Divider } from './Divider';

const meta: Meta<typeof Divider> = {
  title: 'Components/Divider',
  component: Divider,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'The one 1 px hairline between rows and sections, in the separator colour. Horizontal or vertical.' } },
  },
  args: { orientation: 'horizontal' },
  argTypes: { orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] } },
};
export default meta;
type Story = StoryObj<typeof Divider>;

export const Playground: Story = {
  render: (args) => (
    <div style={{ display: 'flex', width: 'var(--size-popover)', height: 'var(--space-40)', alignItems: 'center' }}>
      <Divider {...args} />
    </div>
  ),
};

function Grid() {
  return (
    <div style={{ width: 'var(--size-popover)', display: 'grid', gap: 'var(--space-12)' }}>
      <span>Review pricing page</span>
      <Divider />
      <span>Update the report</span>
      <div style={{ display: 'flex', gap: 'var(--space-12)', alignItems: 'center', height: 'var(--space-24)' }}>
        <span>Design</span>
        <Divider orientation="vertical" />
        <span>Ada Park</span>
      </div>
    </div>
  );
}

export const Both: Story = { render: () => <Grid /> };

export const BothThemes: Story = {
  name: 'Both orientations, light and dark',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <ThemeSplit>
      <Grid />
    </ThemeSplit>
  ),
};

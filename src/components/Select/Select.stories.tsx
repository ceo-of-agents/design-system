import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid } from '../_internal/controls-story-kit';
import { Select } from './Select';

const options = [
  <option key="a" value="a">First option</option>,
  <option key="b" value="b">Second option</option>,
  <option key="c" value="c">Third option</option>,
];

const meta: Meta<typeof Select> = {
  title: 'Components/Select',
  tags: ['autodocs'],
  component: Select,
  parameters: { layout: 'padded', docs: { description: { component: 'A native `<select>`, styled, with a chevron. The `quiet` variant has no border and sits inline (model, effort). `width="setting"` fixes the width for a settings row.' } } },
  args: { 'aria-label': 'Sort order', variant: 'default', size: 'md', disabled: false, invalid: false, children: options },
  argTypes: {
    variant: { control: 'inline-radio', options: ['default', 'quiet'] },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
    children: { control: false },
  },
};
export default meta;
type Story = StoryObj<typeof Select>;

export const Playground: Story = {};

const states = ['default', 'hover', 'focus', 'disabled', 'error'] as const;
type State = (typeof states)[number];

function sel(variant: 'default' | 'quiet', size: 'sm' | 'md', s: State) {
  const cls = s === 'hover' ? 'is-hover' : s === 'focus' ? 'is-focus' : undefined;
  return (
    <div style={{ width: variant === 'quiet' ? 'auto' : 'var(--size-popover)' }}>
      <Select aria-label="Sort order" variant={variant} size={size} disabled={s === 'disabled'} invalid={s === 'error'} defaultValue="b" className={cls}>
        {options}
      </Select>
    </div>
  );
}

function Grid() {
  return (
    <StateGrid
      states={states}
      rows={[
        { label: 'default md', render: (s: State) => sel('default', 'md', s) },
        { label: 'default sm', render: (s: State) => sel('default', 'sm', s) },
        { label: 'quiet', render: (s: State) => sel('quiet', 'sm', s) },
      ]}
    />
  );
}

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

export const QuietSizedToLabel: Story = {
  name: 'Quiet: sized to the current label',
  render: () => (
    <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
      <Select variant="quiet" size="sm" aria-label="Model" defaultValue="short">
        <option value="short">Fast</option>
        <option value="long">Most capable model, extended context</option>
      </Select>
      <Select variant="quiet" size="sm" aria-label="Effort" defaultValue="long">
        <option value="short">Low</option>
        <option value="long">Extra high effort</option>
      </Select>
      <Select variant="quiet" size="sm" aria-label="Mode" defaultValue="short">
        <option value="short">Ask</option>
        <option value="long">Accept edits automatically</option>
      </Select>
    </div>
  ),
};

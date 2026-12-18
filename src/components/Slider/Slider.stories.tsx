import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Slider } from './Slider';

const meta: Meta<typeof Slider> = {
  title: 'Components/Slider',
  tags: ['autodocs'],
  component: Slider,
  parameters: { layout: 'padded', docs: { description: { component: 'A native range input: a 4 px track and a 16 px ink thumb, never violet or teal. Arrow keys, Page Up and Down, Home and End are native. Show the value as text near it when it is not obvious.' } } },
  args: { label: 'Zoom', value: 40 },
  decorators: [(Story) => <div style={{ width: 240 }}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof Slider>;

function Controlled(args: Parameters<typeof Slider>[0]) {
  const [value, setValue] = useState(args.value);
  return <Slider {...args} value={value} onChange={setValue} valueText={`${value}%`} />;
}

export const Default: Story = { render: (args) => <Controlled {...args} /> };
export const Disabled: Story = { args: { disabled: true } };
export const Focus: Story = { args: { className: 'is-focus' } };
export const Hover: Story = { args: { className: 'is-hover' } };

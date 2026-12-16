import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Radio, RadioGroup } from './Radio';

const meta: Meta<typeof RadioGroup> = {
  title: 'Components/Radio',
  tags: ['autodocs'],
  component: RadioGroup,
  subcomponents: { Radio } as Record<string, React.ComponentType<unknown>>,
  parameters: { layout: 'padded', docs: { description: { component: 'Native radios with a shared name, so arrow keys move between them and select. Selected is an ink dot, never violet.' } } },
  args: { name: 'frequency', 'aria-label': 'Frequency', defaultValue: 'weekly', orientation: 'vertical', disabled: false },
  argTypes: { orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] }, children: { control: false } },
};
export default meta;
type Story = StoryObj<typeof RadioGroup>;

export const Playground: Story = {
  render: (args) => (
    <RadioGroup {...args}>
      <Radio value="daily" label="Daily" />
      <Radio value="weekly" label="Weekly" hint="One email a week." />
      <Radio value="never" label="Never" />
    </RadioGroup>
  ),
};

const values = ['unselected', 'selected'] as const;
const states = ['default', 'hover', 'focus-visible', 'disabled'] as const;
type State = (typeof states)[number];

function cell(value: (typeof values)[number], s: State) {
  const cls = [s === 'hover' && 'is-hover', s === 'focus-visible' && 'is-focus', value === 'selected' && 'is-on'].filter(Boolean).join(' ');
  return <Radio value="x" name={`grid-${value}-${s}`} label="Weekly" className={cls} defaultChecked={value === 'selected'} disabled={s === 'disabled'} />;
}

function Grid() {
  return <StateGrid states={states} rows={values.map((v) => ({ label: v, render: (s: State) => cell(v, s) }))} />;
}

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

export const BothThemes: Story = {
  name: 'State grid, light and dark',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <ThemeSplit>
      <Grid />
    </ThemeSplit>
  ),
};

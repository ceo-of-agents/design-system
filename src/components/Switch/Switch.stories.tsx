import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Switch } from './Switch';

const meta: Meta<typeof Switch> = {
  title: 'Components/Switch',
  tags: ['autodocs'],
  component: Switch,
  parameters: { layout: 'padded', docs: { description: { component: 'A `role="switch"` button. Space and Enter toggle it. On is an ink track, never violet.' } } },
  args: { label: 'Notify me', disabled: false },
  argTypes: { checked: { control: 'boolean' } },
};
export default meta;
type Story = StoryObj<typeof Switch>;

export const Playground: Story = {};

const values = ['off', 'on'] as const;
const states = ['default', 'hover', 'focus-visible', 'disabled'] as const;
type State = (typeof states)[number];

function cell(value: (typeof values)[number], s: State) {
  const cls = [s === 'hover' && 'is-hover', s === 'focus-visible' && 'is-focus', value === 'on' && 'is-on'].filter(Boolean).join(' ');
  return <Switch label="Notify me" className={cls} checked={value === 'on'} disabled={s === 'disabled'} />;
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

import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Checkbox } from './Checkbox';

const meta: Meta<typeof Checkbox> = {
  title: 'Components/Checkbox',
  tags: ['autodocs'],
  component: Checkbox,
  parameters: { layout: 'padded', docs: { description: { component: 'A native checkbox drawn as an ink box. Checked and mixed are ink, never violet. Mixed is the native `indeterminate` property.' } } },
  args: { label: 'Notify me', disabled: false, indeterminate: false },
};
export default meta;
type Story = StoryObj<typeof Checkbox>;

export const Playground: Story = {};
export const WithHint: Story = { args: { hint: 'We send one email a week.' } };

const values = ['unchecked', 'checked', 'mixed'] as const;
const states = ['default', 'hover', 'focus-visible', 'disabled'] as const;
type State = (typeof states)[number];

function cell(value: (typeof values)[number], s: State) {
  const cls = [s === 'hover' && 'is-hover', s === 'focus-visible' && 'is-focus', value === 'checked' && 'is-on', value === 'mixed' && 'is-mixed'].filter(Boolean).join(' ');
  return (
    <Checkbox
      label="Notify me"
      className={cls}
      defaultChecked={value === 'checked'}
      indeterminate={value === 'mixed'}
      disabled={s === 'disabled'}
      readOnly
    />
  );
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

import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { OptionGroup, OptionRow } from './OptionRow';

const meta: Meta<typeof OptionGroup> = {
  title: 'Components/Option row',
  tags: ['autodocs'],
  component: OptionGroup,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A choice drawn as a row: a mark (a letter for decision options, a Radio or Checkbox mark in question cards), the option, an optional outline "Recommended" chip and a one-sentence consequence. Single choice is a radio group with a roving tabindex: arrows move and select, Space selects, Tab leaves the group. In the focus view only Up and Down move, so Left and Right are free. Multiple choice is a group of checkbox rows, each a tab stop. "Other" shows a small text input under the row while it is selected. Selection is a 2 px ink ring plus a heavier label, never a violet or green tint. "Recommended" is part of the row\'s accessible name and marks at most one row. The group has no submit button: the view\'s primary action sits below it.',
      },
    },
  },
  args: { mode: 'single', verticalKeysOnly: false },
  argTypes: { mode: { control: 'inline-radio', options: ['single', 'multiple'] } },
};
export default meta;
type Story = StoryObj<typeof OptionGroup>;

const narrow = { width: 'calc(var(--size-popover) + var(--size-menu-min))' };

export const Playground: Story = {
  render: (args) => (
    <div style={narrow}>
      <OptionGroup aria-label="Pick one" {...args} key={args.mode}>
        <OptionRow value="a" label="Keep the draft" description="Nothing is sent until you approve it." recommended="Recommended" />
        <OptionRow value="b" label="Send it now" description="The recipients see it straight away." />
        <OptionRow value="c" label="Archive it" description="The thread moves to the archive." disabled />
        <OptionRow value="other" label="Other" otherInput={{ 'aria-label': 'Your answer', placeholder: 'Say what you would like' }} />
      </OptionGroup>
    </div>
  ),
};

const variants = ['Single choice', 'Decision (letter)', 'Multiple choice', 'Recommended', 'Other'] as const;
type Variant = (typeof variants)[number];
const firstStates = ['default', 'hover', 'pressed'] as const;
const secondStates = ['selected', 'focus-visible', 'disabled'] as const;
type State = (typeof firstStates)[number] | (typeof secondStates)[number];

function Cell({ variant, state }: { variant: Variant; state: State }) {
  const cls = state === 'hover' ? 'is-hover' : state === 'pressed' ? 'is-pressed' : state === 'focus-visible' ? 'is-focus' : undefined;
  const selected = state === 'selected';
  const disabled = state === 'disabled';
  const multiple = variant === 'Multiple choice';
  return (
    <div style={{ width: 'var(--size-popover)' }}>
      <OptionGroup
        aria-label={`${variant} ${state}`}
        mode={multiple ? 'multiple' : 'single'}
        value={!multiple && selected ? 'x' : undefined}
        defaultValues={multiple && selected ? ['x'] : undefined}
      >
        <OptionRow
          value="x"
          className={cls}
          disabled={disabled}
          label={variant === 'Other' ? 'Other' : variant === 'Multiple choice' ? 'Include the logs' : 'Keep the draft'}
          letter={variant === 'Decision (letter)' ? 'A' : undefined}
          recommended={variant === 'Recommended' ? 'Recommended' : undefined}
          description={variant === 'Other' ? undefined : 'Nothing is sent until you approve it.'}
          otherInput={variant === 'Other' ? { 'aria-label': 'Your answer', placeholder: 'Say what you would like' } : undefined}
        />
      </OptionGroup>
    </div>
  );
}

function Grid() {
  return (
    <div className="ds-kit-stack">
      {[firstStates, secondStates].map((states) => (
        <StateGrid
          key={states.join()}
          states={states}
          rows={variants.map((variant) => ({ label: variant, render: (state: State) => <Cell variant={variant} state={state} /> }))}
        />
      ))}
    </div>
  );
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

export const Decision: Story = {
  name: 'Decision options with letters',
  render: () => (
    <div style={narrow}>
      <OptionGroup aria-label="Options" defaultValue="a" verticalKeysOnly>
        <OptionRow value="a" letter="A" label="Ship the change this week" description="The team reviews it on Thursday." recommended="Recommended" />
        <OptionRow value="b" letter="B" label="Wait for the next release" description="Nothing changes until then." />
      </OptionGroup>
    </div>
  ),
};

export const Multiple: Story = {
  name: 'Multiple choice (pick one or more)',
  render: () => (
    <div style={narrow}>
      <OptionGroup mode="multiple" aria-label="Pick one or more" defaultValues={['logs']}>
        <OptionRow value="logs" label="Logs" description="Adds the last 200 lines." />
        <OptionRow value="metrics" label="Metrics" />
        <OptionRow value="other" label="Other" otherInput={{ 'aria-label': 'Anything else', placeholder: 'Say what to add' }} />
      </OptionGroup>
    </div>
  ),
};

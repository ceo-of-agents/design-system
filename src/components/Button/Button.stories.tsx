import type { Meta, StoryObj } from '@storybook/react';
import { Glyph } from '../_internal/glyphs';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Button } from './Button';
import type { ButtonSize, ButtonVariant } from './Button';

const meta: Meta<typeof Button> = {
  title: 'Components/Button',
  tags: ['autodocs'],
  component: Button,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'One filled ink button (`primary`) per view; every other action is `quiet` (default) or `ghost`. `destructive` is quiet with a danger label. `danger` is a red solid fill and is only the primary of a destructive confirm dialog. `option` is a full-width decision row with a letter. Loading puts the shared spinner before the label. Hover and pressed step one shade; disabled uses the disabled tokens, never opacity.',
      },
    },
  },
  args: { children: 'Save changes', variant: 'primary', size: 'md', loading: false, disabled: false },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'quiet', 'ghost', 'destructive', 'danger', 'option'] },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
    leadingIcon: { control: false },
  },
};
export default meta;
type Story = StoryObj<typeof Button>;

export const Playground: Story = {};

const variants: ButtonVariant[] = ['primary', 'quiet', 'ghost', 'destructive', 'danger'];
const sizes: ButtonSize[] = ['md', 'sm'];
const states = ['default', 'hover', 'pressed', 'focus-visible', 'disabled', 'loading'] as const;
type State = (typeof states)[number];

function cell(variant: ButtonVariant, size: ButtonSize, state: State, withIcon: boolean) {
  const stateClass = state === 'hover' ? 'is-hover' : state === 'pressed' ? 'is-pressed' : state === 'focus-visible' ? 'is-focus' : undefined;
  return (
    <Button
      variant={variant}
      size={size}
      className={stateClass}
      disabled={state === 'disabled'}
      loading={state === 'loading'}
      leadingIcon={withIcon ? <Glyph name="check" /> : undefined}
      letter={variant === 'option' ? 'A' : undefined}
    >
      {variant === 'option' ? 'Flat price per month' : 'Save changes'}
    </Button>
  );
}

function Grid() {
  return (
    <StateGrid
      states={states}
      rows={[
        ...variants.flatMap((variant) => sizes.map((size) => ({ label: `${variant} ${size}`, render: (s: State) => cell(variant, size, s, false) }))),
        { label: 'quiet, leading icon', render: (s: State) => cell('quiet', 'md', s, true) },
        { label: 'ghost sm, leading icon', render: (s: State) => cell('ghost', 'sm', s, true) },
      ]}
    />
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

export const WithIcons: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 'var(--space-12)' }}>
      <Button {...args} leadingIcon={<Glyph name="check" />}>
        Save changes
      </Button>
      <Button {...args} variant="quiet" leadingIcon={<Glyph name="search" />}>
        Find files
      </Button>
    </div>
  ),
};

export const Options: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-4)', width: '22rem' }}>
      <Button variant="option" letter="A">
        Flat price per month
      </Button>
      <Button variant="option" letter="B">
        Pay per use
      </Button>
    </div>
  ),
};

/** One column of states: the option row is full width, so it keeps its own story instead of stretching the state grid. */
function OptionStates() {
  return (
    <div style={{ display: 'grid', gap: 'var(--space-12)', width: '20rem' }}>
      {states.map((state) => (
        <div key={state} style={{ display: 'grid', gap: 'var(--space-4)' }}>
          <span style={{ font: 'var(--font-caption)', color: 'var(--color-text-muted)' }}>{state}</span>
          {cell('option', 'md', state, false)}
        </div>
      ))}
    </div>
  );
}

export const OptionStatesStory: Story = { name: 'Option states', render: () => <OptionStates /> };

export const OptionStatesBothThemes: Story = {
  name: 'Option states, light and dark',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <ThemeSplit>
      <OptionStates />
    </ThemeSplit>
  ),
};

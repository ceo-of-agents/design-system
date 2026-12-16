import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Textarea } from './Textarea';

const meta: Meta<typeof Textarea> = {
  title: 'Components/Textarea',
  tags: ['autodocs'],
  component: Textarea,
  parameters: { layout: 'padded', docs: { description: { component: 'A native textarea. `autosize` grows it with its content. `variant="composer"` is the borderless field inside a composer shell. Error is `aria-invalid` and a danger border.' } } },
  args: { 'aria-label': 'Message', placeholder: 'Message', disabled: false, invalid: false, autosize: false },
};
export default meta;
const narrow = [(Story: () => JSX.Element) => <div style={{ width: 'var(--size-popover)' }}><Story /></div>];
type Story = StoryObj<typeof Textarea>;

export const Playground: Story = { decorators: narrow };
export const Autosize: Story = { args: { autosize: true }, decorators: narrow };
export const Composer: Story = {
  args: { variant: 'composer', placeholder: 'Message Ada' },
  decorators: [
    (Story: () => JSX.Element) => (
      <div
        style={{
          width: 'var(--size-popover)',
          padding: '0 var(--space-12)',
          border: 'var(--border-width-hairline) solid var(--color-border-control)',
          borderRadius: 'var(--radius-lg)',
        }}
      >
        <Story />
      </div>
    ),
  ],
};

const states = ['default', 'hover', 'focus', 'filled', 'disabled', 'error'] as const;
type State = (typeof states)[number];

function Grid() {
  return (
    <StateGrid
      states={states}
      rows={[
        {
          label: 'textarea',
          render: (s: State) => (
            <div style={{ width: 'var(--size-popover)' }}>
              <Textarea
                aria-label="Message"
                placeholder="Message"
                className={s === 'hover' ? 'is-hover' : s === 'focus' ? 'is-focus' : undefined}
                defaultValue={s === 'filled' ? 'Thanks for the update.' : undefined}
                disabled={s === 'disabled'}
                invalid={s === 'error'}
              />
            </div>
          ),
        },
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

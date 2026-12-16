import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { TextInput } from './TextInput';
import type { TextInputSize } from './TextInput';

const meta: Meta<typeof TextInput> = {
  title: 'Components/TextInput',
  tags: ['autodocs'],
  component: TextInput,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A native input. `variant="search"` adds a leading icon (no clear button); `variant="code"` is mono. Error shows as a danger border and `aria-invalid`; the message and its icon belong to a form field, linked with `aria-describedby`.',
      },
    },
  },
  args: { 'aria-label': 'Email', placeholder: 'Email', variant: 'text', size: 'md', disabled: false, invalid: false },
  argTypes: {
    variant: { control: 'inline-radio', options: ['text', 'code', 'search'] },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
  },
};
export default meta;
const narrow = [(Story: () => JSX.Element) => <div style={{ width: 'var(--size-popover)' }}><Story /></div>];
type Story = StoryObj<typeof TextInput>;

export const Playground: Story = { decorators: narrow };

export const Search: Story = {
  decorators: narrow,
  args: { variant: 'search', 'aria-label': 'Search files', placeholder: 'Search files', defaultValue: 'Quarterly' },
};

export const Code: Story = {
  decorators: narrow,
  args: { variant: 'code', 'aria-label': 'Permission rule', placeholder: 'Bash(npm test)', defaultValue: 'Bash(npm test)' },
};

const states = ['default', 'hover', 'focus', 'filled', 'disabled', 'error'] as const;
type State = (typeof states)[number];

function field(size: TextInputSize, kind: 'text' | 'code' | 'search', s: State) {
  const search = kind === 'search';
  const cls = s === 'hover' ? 'is-hover' : s === 'focus' ? 'is-focus' : undefined;
  return (
    <div style={{ width: 'var(--size-popover)' }}>
      <TextInput
        aria-label={search ? 'Search files' : kind === 'code' ? 'Permission rule' : 'Email'}
        placeholder={search ? 'Search files' : kind === 'code' ? 'Bash(npm test)' : 'Email'}
        variant={kind}
        size={size}
        className={cls}
        defaultValue={s === 'filled' ? (search ? 'Quarterly' : kind === 'code' ? 'Bash(npm test)' : 'ada@example.com') : undefined}
        disabled={s === 'disabled'}
        invalid={s === 'error'}
      />
    </div>
  );
}

function Grid() {
  return (
    <StateGrid
      states={states}
      rows={[
        { label: 'text md', render: (s: State) => field('md', 'text', s) },
        { label: 'text sm', render: (s: State) => field('sm', 'text', s) },
        { label: 'code md', render: (s: State) => field('md', 'code', s) },
        { label: 'search md', render: (s: State) => field('md', 'search', s) },
        { label: 'search sm', render: (s: State) => field('sm', 'search', s) },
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

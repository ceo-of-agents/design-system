import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { TextInput } from './TextInput';
import type { TextInputSize } from './TextInput';

const meta: Meta<typeof TextInput> = {
  title: 'Components/TextInput',
  component: TextInput,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A native input. `variant="search"` adds a leading icon and, with `clearLabel`, a clear button. Error shows as a danger border and `aria-invalid`; the message and its icon belong to a form field, linked with `aria-describedby`.',
      },
    },
  },
  args: { 'aria-label': 'Email', placeholder: 'Email', variant: 'text', size: 'md', disabled: false, invalid: false },
  argTypes: {
    variant: { control: 'inline-radio', options: ['text', 'search'] },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
  },
};
export default meta;
const narrow = [(Story: () => JSX.Element) => <div style={{ width: 'var(--size-popover)' }}><Story /></div>];
type Story = StoryObj<typeof TextInput>;

export const Playground: Story = { decorators: narrow };

export const Search: Story = {
  decorators: narrow,
  args: { variant: 'search', 'aria-label': 'Search', placeholder: 'Search', clearLabel: 'Clear search', defaultValue: 'Quarterly' },
};

const states = ['default', 'hover', 'focus', 'filled', 'disabled', 'error'] as const;
type State = (typeof states)[number];

function field(size: TextInputSize, search: boolean, s: State) {
  const cls = s === 'hover' ? 'is-hover' : s === 'focus' ? 'is-focus' : undefined;
  return (
    <div style={{ width: 'var(--size-popover)' }}>
      <TextInput
        aria-label={search ? 'Search' : 'Email'}
        placeholder={search ? 'Search' : 'Email'}
        variant={search ? 'search' : 'text'}
        clearLabel={search ? 'Clear search' : undefined}
        size={size}
        className={cls}
        defaultValue={s === 'filled' ? (search ? 'Quarterly' : 'name@example.com') : undefined}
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
        { label: 'text md', render: (s: State) => field('md', false, s) },
        { label: 'text sm', render: (s: State) => field('sm', false, s) },
        { label: 'search md', render: (s: State) => field('md', true, s) },
        { label: 'search sm', render: (s: State) => field('sm', true, s) },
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

function ControlledSearchDemo() {
  const [value, setValue] = useState('Quarterly');
  return <TextInput variant="search" aria-label="Search" placeholder="Search" clearLabel="Clear search" value={value} onChange={(e) => setValue(e.target.value)} />;
}

export const ControlledSearch: Story = { render: () => <ControlledSearchDemo /> };

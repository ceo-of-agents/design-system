import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Chip, FileChip, FilterChip } from './Chip';
import type { ChipTone } from './Chip';

const meta: Meta<typeof Chip> = {
  title: 'Components/Chip',
  tags: ['autodocs'],
  component: Chip,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Chips are sentence case, `small` type on the soft fill, capsule shaped. `Chip` labels a kind, an urgency or a status; `FileChip` is an attached file that can be removed (button, or Backspace and Delete while focused); `FilterChip` is a toggle with `aria-pressed` and a check mark when on. Red, amber and green appear only on status tones.',
      },
    },
  },
  args: { children: 'Design', tone: 'neutral' },
  argTypes: { tone: { control: 'inline-radio', options: ['neutral', 'outline', 'success', 'warning', 'danger'] } },
};
export default meta;
type Story = StoryObj<typeof Chip>;

export const Playground: Story = {};

function FilterDemo() {
  const [on, setOn] = useState(false);
  return (
    <FilterChip pressed={on} onPressedChange={setOn}>
      Needs review
    </FilterChip>
  );
}

function FileDemo() {
  const [files, setFiles] = useState(['report.pdf', 'pricing.csv']);
  return (
    <div style={{ display: 'flex', gap: 'var(--space-8)' }}>
      {files.map((f) => (
        <FileChip key={f} name={f} removeLabel={`Remove ${f}`} onRemove={() => setFiles((all) => all.filter((x) => x !== f))} />
      ))}
    </div>
  );
}

export const FilterPlayground: Story = { name: 'Filter chip playground', render: () => <FilterDemo /> };

export const FilePlayground: Story = { name: 'File chip playground', render: () => <FileDemo /> };

const toneRows: Array<[string, ChipTone, string]> = [
  ['Kind', 'neutral', 'Design'],
  ['Hint, outline', 'outline', 'Recommended'],
  ['Urgency', 'warning', 'High'],
  ['Status, success', 'success', 'Loaded'],
  ['Status, warning', 'warning', 'Needs action'],
  ['Status, danger', 'danger', 'Blocked'],
];
const states = ['default', 'hover', 'pressed', 'focus-visible', 'disabled'] as const;
type State = (typeof states)[number];
const cls = (s: State) => (s === 'hover' ? 'is-hover' : s === 'pressed' ? 'is-pressed' : s === 'focus-visible' ? 'is-focus' : undefined);

function Grid() {
  return (
    <>
      <StateGrid
        states={['text only', 'with icon'] as const}
        rows={toneRows.map(([label, tone, text]) => ({
          label,
          render: (s: string) => (
            <Chip tone={tone} icon={s === 'with icon' ? (tone === 'success' ? 'check' : tone === 'warning' || tone === 'danger' ? 'alert' : 'info') : undefined}>
              {text}
            </Chip>
          ),
        }))}
      />
      <StateGrid
        states={['default'] as const}
        rows={[
          {
            label: 'Compact, more, file',
            render: () => (
              <div style={{ display: 'flex', gap: 'var(--space-8)' }}>
                <Chip compact>Sonnet</Chip>
                <Chip compact>+1</Chip>
                <FileChip name="report.pdf" onOpen={() => {}} />
              </div>
            ),
          },
        ]}
      />
      <StateGrid
        states={states}
        rows={[
          {
            label: 'File chip',
            render: (s: State) => (
              <FileChip name="report.pdf" removeLabel="Remove report.pdf" onRemove={() => {}} className={cls(s)} aria-disabled={s === 'disabled' || undefined} />
            ),
          },
          {
            label: 'Filter chip, off',
            render: (s: State) => (
              <FilterChip pressed={false} className={cls(s)} disabled={s === 'disabled'}>
                Needs review
              </FilterChip>
            ),
          },
          {
            label: 'Filter chip, selected',
            render: (s: State) => (
              <FilterChip pressed className={cls(s)} disabled={s === 'disabled'}>
                Needs review
              </FilterChip>
            ),
          },
        ]}
      />
    </>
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

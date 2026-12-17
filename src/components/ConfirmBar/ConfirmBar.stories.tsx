import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { ForceState } from '../_internal/overlay-story-kit';
import type { ForcedState } from '../_internal/overlay-story-kit';
import { ConfirmBar } from './ConfirmBar';

const meta: Meta<typeof ConfirmBar> = {
  title: 'Components/ConfirmBar',
  tags: ['autodocs'],
  component: ConfirmBar,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A small reversible act, asked in place: the question, a ghost cancel and a confirm. It is a capsule on `bg.soft`. Focus moves to Cancel when it opens, Escape cancels, and focus goes back to the control that opened it (confirming too). The confirm button is primary only in a view with no other filled button (Settings); inside the composer, where Send is the primary, it stays quiet. Use a Dialog for a destructive act.',
      },
    },
  },
  args: { question: 'Switch to Auto mode?', confirmLabel: 'Switch to Auto mode', cancelLabel: 'Cancel', confirmVariant: 'quiet' },
  argTypes: { confirmVariant: { control: 'inline-radio', options: ['quiet', 'primary'] }, fallbackFocus: { control: false } },
};
export default meta;
type Story = StoryObj<typeof ConfirmBar>;

export const Playground: Story = {
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    return (
      <div style={{ display: 'grid', gap: 'var(--space-12)', maxWidth: 'var(--size-measure)' }}>
        <div>
          <Button onClick={() => setOpen(true)}>Auto mode</Button>
        </div>
        {open ? <ConfirmBar {...args} onConfirm={() => setOpen(false)} onCancel={() => setOpen(false)} /> : null}
      </div>
    );
  },
};

const columns = ['Settings (confirm primary)', 'Composer (confirm quiet)'] as const;
const replaceColumns = ['Stop and replace (quiet)'] as const;
type Column = (typeof columns)[number] | (typeof replaceColumns)[number];
const rows = ['default', 'cancel focus', 'confirm hover', 'confirm pressed'] as const;
type Row = (typeof rows)[number];
const forced: Partial<Record<Row, { state: ForcedState; index: number }>> = {
  'cancel focus': { state: 'focus', index: 0 },
  'confirm hover': { state: 'hover', index: 1 },
  'confirm pressed': { state: 'pressed', index: 1 },
};

function cell(column: Column, row: Row) {
  const stop = column === 'Stop and replace (quiet)';
  const bar = (
    <ConfirmBar
      autoFocus={false}
      question={stop ? 'Stop and replace?' : 'Switch to Auto mode?'}
      confirmLabel={stop ? 'Stop and replace' : 'Switch to Auto mode'}
      cancelLabel={stop ? 'Keep waiting' : 'Cancel'}
      confirmVariant={column === 'Settings (confirm primary)' ? 'primary' : 'quiet'}
      onConfirm={() => undefined}
      onCancel={() => undefined}
    />
  );
  const force = forced[row];
  return <div style={{ width: 'calc(var(--size-toast) + var(--space-96) + var(--space-24))' }}>{force ? <ForceState state={force.state} index={force.index}>{bar}</ForceState> : bar}</div>;
}

function Grid() {
  // Rows are the states and columns the variants, so the grids stay inside 1280 px. "Cancel focus" is where focus lands on open.
  return (
    <div style={{ display: 'grid', gap: 'var(--space-24)' }}>
      <StateGrid states={columns} rows={rows.map((row) => ({ label: row, render: (c: Column) => cell(c, row) }))} />
      <StateGrid states={replaceColumns} rows={rows.map((row) => ({ label: row, render: (c: Column) => cell(c, row) }))} />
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

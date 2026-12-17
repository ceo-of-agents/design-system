import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { SkillsList, SkillsRow, SkillsRowSkeleton } from './SkillsRow';
import type { SkillsRowProps } from './SkillsRow';

const meta: Meta<typeof SkillsRow> = {
  title: 'Molecules/Skills row',
  tags: ['autodocs'],
  component: SkillsRow,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A skill in a list: the name over a one-line description, status, fork and script chips (always words), stacked 20 px org tiles and a quiet "Connect…" button. `SkillsList` has two modes: `select` is a listbox (one tab stop, Up, Down, Home, End move, Enter opens the detail) and `open` is a list of button rows. The selected row is `bg.selected` plus a heavier name. `SkillsRowSkeleton` keeps the height of a real row.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof SkillsRow>;

const sample: Omit<SkillsRowProps, 'className'> = {
  name: 'Summarise a thread',
  description: 'Turns a long conversation into five lines.',
  chips: [{ label: 'Ready', tone: 'success', icon: 'check' }, { label: 'Script' }],
  orgs: [{ name: 'Acme' }, { name: 'Harbor Studio' }, { name: 'Northwind' }],
  orgsLabel: 'Used in Acme, Harbor Studio and Northwind',
  connectLabel: 'Connect…',
  onConnect: () => {},
};

function Playground() {
  const [selected, setSelected] = useState('Draft a reply');
  const names: Array<[string, string, SkillsRowProps['chips']]> = [
    ['Summarise a thread', 'Turns a long conversation into five lines.', [{ label: 'Ready', tone: 'success', icon: 'check' }]],
    ['Draft a reply', 'Writes a first answer for you to edit.', [{ label: 'Fork' }]],
    ['Check a claim', 'Looks for a source and says what it found.', [{ label: 'Needs attention', tone: 'warning', icon: 'alert' }]],
    ['Export a report', 'Sends the weekly report to a folder.', [{ label: 'Error', tone: 'danger', icon: 'alert' }, { label: 'Script' }]],
  ];
  return (
    <div style={{ width: 'calc(var(--size-popover) * 2)' }}>
      <SkillsList label="Skills">
        {names.map(([name, description, chips]) => (
          <SkillsRow key={name} name={name} description={description} chips={chips} selected={selected === name} onSelect={() => setSelected(name)} />
        ))}
      </SkillsList>
    </div>
  );
}

export const Playground_: Story = { name: 'Playground (select mode)', render: () => <Playground /> };

const states = ['default', 'hover', 'focus-visible', 'selected'] as const;
type State = (typeof states)[number];

function Grid() {
  const width = 'calc(var(--size-popover) * 1.25)';
  return (
    <>
      <StateGrid
        states={states}
        rows={[
          {
            label: 'Row',
            render: (s: State) => (
              <div style={{ width }}>
                <SkillsList label={`Skills, ${s}`} mode="open">
                  <SkillsRow {...sample} selected={s === 'selected'} className={s === 'hover' ? 'is-hover' : s === 'focus-visible' ? 'is-focus' : undefined} />
                </SkillsList>
              </div>
            ),
          },
        ]}
      />
      <StateGrid
        states={['select mode', 'open mode', 'skeleton'] as const}
        rows={[
          {
            label: 'List',
            render: (s: string) => (
              <div style={{ width }}>
                {s === 'skeleton' ? (
                  <SkillsList label="Loading skills" loading>
                    <SkillsRowSkeleton />
                    <SkillsRowSkeleton />
                  </SkillsList>
                ) : (
                  <SkillsList label={`Skills, ${s}`} mode={s === 'open mode' ? 'open' : 'select'}>
                    <SkillsRow {...sample} />
                    <SkillsRow name="Draft a reply" description="Writes a first answer for you to edit." chips={[{ label: 'Fork' }]} selected />
                    <SkillsRow name="Export a report" description="Sends the weekly report to a folder." chips={[{ label: 'Error', tone: 'danger', icon: 'alert' }]} />
                  </SkillsList>
                )}
              </div>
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

import { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Avatar } from '../Avatar/Avatar';
import { StateGrid } from '../_internal/controls-story-kit';
import { SkillsCopyLine } from './SkillsCopyLine';
import type { SkillsCopyLineProps } from './SkillsCopyLine';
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
          'A skill in a list: the name over a one-line description, status, fork and script chips (always words), stacked 20 px org tiles and a quiet "Connect…" button. `SkillsList` has two modes: `select` is a listbox (one tab stop, Up, Down, Home, End move, Enter opens the detail) and `open` is a list of button rows. The selected row is `bg.selected` plus a heavier name. In `open` mode `copies` draws `SkillsCopyLine`s under the row. `SkillsRowSkeleton` keeps the height of a real row.',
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

function Grid() {
  const width = 'calc(var(--size-popover) * 2)';
  return (
    <>
      <StateGrid
        states={['row'] as const}
        rows={states.map((s) => ({
          label: s,
          render: () => (
            <div style={{ width }}>
              <SkillsList label={`Skills, ${s}`} mode="open">
                <SkillsRow {...sample} selected={s === 'selected'} className={s === 'hover' ? 'is-hover' : s === 'focus-visible' ? 'is-focus' : undefined} />
              </SkillsList>
            </div>
          ),
        }))}
      />
      <StateGrid
        states={['list'] as const}
        rows={(['select mode', 'open mode', 'skeleton'] as const).map((s) => ({
          label: s,
          render: () => (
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
        }))}
      />
    </>
  );
}

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

export const AsideSlots: Story = {
  name: 'Aside slots',
  render: () => (
    <SkillsList label="Skills" mode="open">
      <SkillsRow
        {...sample}
        aside={
          <span aria-hidden="true">
            <Avatar kind="department" size={20} name="Design" decorative />
            <Avatar kind="department" size={20} name="Research" decorative />
          </span>
        }
        connectLabel="Connect…"
        connectAriaLabel="Connect Summarise a thread"
      />
      <SkillsRow name="Draft a reply" description="Writes a first answer for you to edit." notConnectedText="Not connected" connectLabel="Connect…" connectBusy />
      <SkillsRow name="Export a report" description="Sends the weekly report to a folder." notConnectedText="Not connected" connectLabel="Connect…" connectDisabled connectDisabledReason="Connect a folder first." />
    </SkillsList>
  ),
};

const copyChips = {
  adapted: { label: 'Adapted by this org' },
  changed: { label: 'The original changed', tone: 'warning', icon: 'alert' },
  draft: { label: 'Different from the copy in use' },
  missing: { label: 'Original not available here', tone: 'warning', icon: 'alert' },
} as const;

const usedByLabel = (names: string[]) => `used by ${names.join(' and ')}`;
const users = (...names: string[]) => names.map((name) => ({ name }));

const copyRow = {
  connectLabel: 'Connect…',
  moreCopiesLabel: (n: number) => (n === 1 ? 'Show 1 more copy' : `Show ${n} more copies`),
  fewerCopiesLabel: 'Show fewer',
};

const line = (org: string, extra: Partial<SkillsCopyLineProps> = {}) => (
  <SkillsCopyLine key={org} title={`Copy in ${org}`} notConnectedText="Not connected" usedByLabel={usedByLabel} onOpen={() => {}} {...extra} />
);

function copies(name: string, lines: ReactElement[], extra: Partial<SkillsRowProps> = {}) {
  return (
    <SkillsRow
      {...copyRow}
      name={name}
      description="Turns the week's notes into a one-page report."
      chips={[{ label: 'Plugin: Writing kit' }]}
      copiesLabel={`Copies of ${name}`}
      copies={lines}
      onSelect={() => {}}
      {...extra}
    />
  );
}

const inList = (children: ReactNode, width = 'var(--size-breakpoint-settings-compact)') => (
  <div style={{ maxWidth: width }}>
    <SkillsList label="Skills" mode="open">
      {children}
    </SkillsList>
  </div>
);

const connected = line('Harbor Studio', { users: users('Design', 'Research') });
const many = [
  connected,
  line('Juniper Lane'),
  line('Northwind', { chips: [copyChips.adapted], users: users('Design', 'Research', 'Sales', 'Support', 'Finance', 'Product') }),
  line('Orchard Works', { chips: [copyChips.changed, copyChips.adapted], users: users('Sales') }),
  line('Pebble Labs', { note: 'Copied from Northwind' }),
];
const longOrg = 'The Harbor Studio and Northwind Joint Research and Publishing Cooperative';

export const NoCopies: Story = { name: 'Copies: none', render: () => inList(<SkillsRow {...sample} />) };
export const OneConnected: Story = { name: 'Copies: one connected', render: () => inList(copies('Weekly report', [connected])) };
export const NotConnected: Story = { name: 'Copies: not connected', render: () => inList(copies('Weekly report', [line('Juniper Lane')])) };
export const AdaptedCopy: Story = { name: 'Copies: adapted', render: () => inList(copies('Weekly report', [line('Harbor Studio', { chips: [copyChips.adapted], users: users('Design') })])) };
export const OriginalChanged: Story = { name: 'Copies: original changed', render: () => inList(copies('Weekly report', [line('Harbor Studio', { chips: [copyChips.changed, copyChips.adapted], users: users('Design') })])) };
export const MixedUsers: Story = {
  name: 'Copies: chief of staff and departments',
  render: () =>
    inList(
      copies('Weekly report', [
        line('Harbor Studio', { users: [{ name: 'Chief of staff', kind: 'cos' }, { name: 'Design', look: 'blue' }, { name: 'Research', look: 'moss' }] }),
        line('Northwind', { users: [{ name: 'Design', look: 'pink' }, { name: 'Chief of staff', kind: 'cos' }, ...users('Sales', 'Support', 'Finance', 'Product')] }),
      ]),
    ),
};
export const MoreThanThree: Story = { name: 'Copies: more than three', render: () => inList(copies('Weekly report', many)) };
export const OriginalMissing: Story = {
  name: 'Copies: original missing',
  render: () => inList(copies('Weekly report', [connected, line('Juniper Lane')], { chips: [copyChips.missing], connectLabel: undefined })),
};
export const DraftLine: Story = {
  name: 'Copies: draft line',
  render: () => inList(copies('Weekly report', [connected, <SkillsCopyLine key="draft" title="Draft in Harbor Studio" chips={[copyChips.draft]} onOpen={() => {}} />])),
};
export const LongOrgName: Story = {
  name: 'Copies: long org name',
  render: () => inList(copies('Weekly report', [line(longOrg, { note: `Copied from ${longOrg}`, chips: [copyChips.changed, copyChips.adapted], users: users('Design', 'Research') })])),
};
export const NarrowList: Story = {
  name: 'Copies: narrow list',
  render: () => inList(copies('Weekly report', many, { defaultCopiesExpanded: true }), 'calc(var(--size-popover) * 1.5)'),
};
export const AmongOtherRows: Story = {
  name: 'Copies: among other rows',
  render: () =>
    inList(
      <>
        <SkillsRow {...sample} />
        {copies('Weekly report', many)}
        <SkillsRow name="Draft a reply" description="Writes a first answer for you to edit." connectLabel="Connect…" notConnectedText="Not connected" onSelect={() => {}} />
        {copies('Check a claim', [line('Harbor Studio', { users: users('Research') })], { selected: true })}
      </>,
    ),
};
export const CopyStates: Story = {
  name: 'Copies: line and row states',
  render: () =>
    inList(
      <>
        {copies('Row hovered', [line('Harbor Studio')], { className: 'is-hover' })}
        {copies('Line hovered', [line('Harbor Studio', { className: 'is-hover', users: users('Design', 'Research') })])}
        {copies('Row focused', [line('Harbor Studio')], { className: 'is-focus' })}
        {copies('Line focused', [line('Harbor Studio', { className: 'is-focus', users: users('Design', 'Research') })])}
      </>,
    ),
};

import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Banner } from '../Banner/Banner';
import { SkillsList, SkillsRow } from '../SkillsRow/SkillsRow';
import { SkillsArea } from './SkillsArea';
import type { SkillsAreaProps } from './SkillsArea';

const meta: Meta<typeof SkillsArea> = {
  title: 'Organisms/SkillsArea',
  tags: ['autodocs'],
  component: SkillsArea,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The full-window Skills view: a strip with search and the one filled button (Add skill), a filter column, underline tabs, a toolbar with the count and sort, and the list of skills rows. Loading is skeleton rows; an empty result says what to do next.',
      },
    },
  },
  args: {
    label: 'Skills',
    title: 'Skills',
    backLabel: 'Back to app',
    onBack: () => undefined,
    accountLine: 'Personal area: your Claude account sam@example.com',
    followNote: 'Your personal skills follow this account. On another computer, sign in with the same account to get them back.',
    searchLabel: 'Search skills',
    addLabel: 'Add skill',
    addMenuLabel: 'Add a skill',
    addItems: [
      { id: 'folder', label: 'Import from a folder…' },
      { id: 'link', label: 'Import from a link…' },
      { id: 'write', label: 'Write a new skill…' },
      { id: 'draft', label: 'Ask a chief of staff to draft one…' },
      { separator: true },
      { id: 'account', label: 'Open your account page' },
    ],
    filtersLabel: 'Filters',
    filters: [
      {
        id: 'source',
        legend: 'Source',
        kind: 'checkbox',
        options: [
          { id: 'personal', label: 'Personal area', count: 4, checked: true },
          { id: 'computer', label: 'This computer', count: 2 },
          { id: 'plugins', label: 'Plugins', count: 3, mixed: true },
          { id: 'plugin-a', label: 'Acme tools', count: 2, child: true, checked: true },
          { id: 'builtin', label: 'Built in', count: 5 },
        ],
      },
      {
        id: 'connected',
        legend: 'Connected',
        kind: 'radio',
        value: 'any',
        options: [
          { id: 'any', label: 'Anywhere' },
          { id: 'yes', label: 'Connected somewhere' },
          { id: 'no', label: 'Not connected yet' },
        ],
      },
      { id: 'needs', legend: 'Needs you', kind: 'checkbox', options: [{ id: 'check', label: 'Needs a check, the original changed or has a problem (1)' }] },
    ],
    clearFiltersLabel: 'Clear filters',
    tabsLabel: 'Skills views',
    tabs: [
      { id: 'yours', label: 'Your skills' },
      { id: 'discover', label: 'Discover' },
    ],
    tab: 'yours',
    onTabChange: () => undefined,
    countText: '3 skills',
    sortLabel: 'Sort by',
    sortOptions: [
      { value: 'name', label: 'Name' },
      { value: 'recent', label: 'Recently added' },
      { value: 'connected', label: 'Most connected' },
    ],
    sort: 'name',
  },
};
export default meta;
type Story = StoryObj<typeof SkillsArea>;

function Demo(args: SkillsAreaProps) {
  const [tab, setTab] = useState(args.tab);
  return (
    <div style={{ height: '100vh' }}>
      <SkillsArea {...args} tab={tab} onTabChange={setTab} />
    </div>
  );
}

export const List: Story = {
  render: (args) => (
    <Demo {...args}>
      <SkillsList label="Skills" mode="open">
        <SkillsRow name="Weekly summary" description="Turns the week’s notes into a one-page summary." chips={[{ label: 'Yours' }, { label: 'Checked 3 Dec', icon: 'check' }]} orgs={[{ name: 'Acme' }]} orgsLabel="Used in Acme" connectLabel="Connect…" />
        <SkillsRow name="Meeting notes" description="Writes clean notes and action items after a call." chips={[{ label: 'Needs a check', tone: 'warning', icon: 'alert' }]} connectLabel="Check first" />
      </SkillsList>
    </Demo>
  ),
};

export const Loading: Story = { render: (args) => <Demo {...args} />, args: { loading: true, loadingLabel: 'Loading skills…' } };

export const EmptyResult: Story = {
  render: (args) => <Demo {...args} />,
  args: { countText: '0 skills', empty: { text: 'No skill matches. Try other words or clear the filters.', actionLabel: 'Clear filters' } },
};

export const SourceError: Story = {
  render: (args) => <Demo {...args} />,
  args: { notices: <Banner role="status" actionLabel="Try again">Could not read This computer: the folder is not available.</Banner> },
};

export const FilterActionAndNoSort: Story = {
  name: 'Filter action and hidden sort',
  render: (args) => <Demo {...args} />,
  args: {
    sortHidden: true,
    filters: [
      {
        id: 'source',
        legend: 'Source',
        kind: 'checkbox',
        options: [
          { id: 'personal', label: 'Personal area', count: 3 },
          { id: 'plugins', label: 'Plugins', count: 2, action: { label: 'Open Plugins', icon: 'settings', onClick: () => undefined } },
        ],
      },
    ],
  },
};

export const HiddenFiltersAndSortSlot: Story = {
  name: 'Hidden filters and own sort control',
  render: (args) => <Demo {...args} />,
  args: { filtersHidden: true, sortSlot: <span>Most installed first</span> },
};

export const RoleDisclosure: Story = {
  name: 'Connected in: role disclosure',
  render: (args) => <Demo {...args} />,
  args: {
    filters: [
      {
        id: 'connected',
        legend: 'Connected in',
        kind: 'checkbox',
        options: [
          { id: 'acme', label: 'Acme', count: 2, mixed: true, disclosure: { label: 'Roles in Acme', open: true, onToggle: () => undefined } },
          { id: 'research', label: 'Research', child: true, checked: true, action: { label: 'Open skills of Research', icon: 'settings', onClick: () => undefined } },
          { id: 'design', label: 'Design', child: true },
          { id: 'north', label: 'Northwind', count: 1, disclosure: { label: 'Roles in Northwind', open: false, onToggle: () => undefined } },
        ],
      },
    ],
  },
};

export const DetailFrame: Story = {
  name: 'Detail frame',
  render: (args) => <Demo {...args} />,
  args: { backLabel: 'All skills', detail: <p>The detail of the selected skill goes here.</p> },
};

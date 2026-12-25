import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { Icon } from '../Icon/Icon';
import { Avatar } from '../Avatar/Avatar';
import { StateGrid } from '../_internal/controls-story-kit';
import { Menu } from './Menu';
import type { MenuEntry } from './Menu';

const meta: Meta<typeof Menu> = {
  title: 'Molecules/Menu',
  tags: ['autodocs'],
  component: Menu,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A menu of actions on the overlay surface (`bg.overlay`, `shadow.sm`, radius `lg`). It opens only on a click or key, never on hover: Enter, Space or Down on a button trigger; the Menu key, Shift+F10 or a right click on a context target. The first item takes focus; Up, Down, Home, End and type-ahead move; Escape closes and returns focus to the trigger; Tab closes and moves on. It sits 8 px from the trigger, aligned to the start edge (end edge in the top bar), and flips to stay 8 px inside the window. Hover and keyboard focus share one `bg.soft` fill, the one place a fill replaces the focus ring. It can hold radio items (with a check), named groups, a row with a submenu, and lines that cannot be chosen; it is at most the window minus 16 px high and scrolls. It is shown in the top layer, so no container clips it. Submenus go at most one level: Right, Enter, Space, click or hover (after the tooltip delay) opens one beside its row, Left or Escape goes back, a second Escape closes the menu.',
      },
    },
  },
  args: { label: 'Add org', align: 'start' },
  argTypes: { align: { control: 'inline-radio', options: ['start', 'end'] }, placement: { control: 'inline-radio', options: ['below', 'right'] }, trigger: { control: false }, items: { control: false } },
};
export default meta;
type Story = StoryObj<typeof Menu>;

const addItems: MenuEntry[] = [
  { id: 'new', label: 'Create a new org', icon: 'plus' },
  { id: 'existing', label: 'Connect an existing org', icon: 'org-chart' },
  { id: 'import', label: 'Import from a folder', icon: 'attach', disabled: true },
];

const orgItems: MenuEntry[] = [
  { id: 'open', label: 'Open chat', description: 'Opens the chat in a new tab.', icon: 'chat' },
  { id: 'settings', label: 'Org settings', description: 'Changes the look, the name and the workers.', icon: 'settings' },
  { separator: true },
  { id: 'close', label: 'Remove org', description: 'Removes it from this list. Its files stay.', icon: 'close', danger: true },
];

const mixedItems: MenuEntry[] = [
  { id: 'open', label: 'Open chat', icon: 'chat' },
  { id: 'rename', label: 'Rename', icon: 'skills' },
  { id: 'archive', label: 'Archive', icon: 'clock', disabled: true },
  { separator: true },
  { id: 'close', label: 'Close Nora’s chat', icon: 'close', danger: true },
];

export const Playground: Story = {
  args: { items: addItems },
  render: (args) => (
    <div style={{ minHeight: 'var(--space-96)' }}>
      <Menu {...args} trigger={<Button leadingIcon={<Icon name="plus" size={16} />}>Add</Button>} />
    </div>
  ),
};

export const ContextMenu: Story = {
  name: 'Context menu (right click, Menu key, Shift+F10)',
  args: { items: mixedItems, label: 'Nora (Engineering)', contextMenu: true },
  render: (args) => (
    <div style={{ minHeight: 'var(--space-96)' }}>
      <Menu {...args} trigger={<button type="button" style={{ border: 0, background: 'none', padding: 0 }}><Avatar kind="department" name="Nora (Engineering)" size={40} /></button>} />
    </div>
  ),
};

export const EndAligned: Story = {
  name: 'Top bar trigger (end aligned, flips)',
  args: { items: orgItems, label: 'Org actions', align: 'end' },
  render: (args) => (
    <div style={{ display: 'flex', justifyContent: 'flex-end', minHeight: 'var(--space-96)' }}>
      <Menu {...args} trigger={<IconButton label="More">{<Icon name="more" size={16} />}</IconButton>} />
    </div>
  ),
};

export const Controlled: Story = {
  name: 'Controlled and open',
  args: { items: mixedItems, label: 'Chat actions' },
  render: function Render(args) {
    const [open, setOpen] = useState(true);
    return (
      <div style={{ minHeight: 'calc(var(--space-96) * 3)' }}>
        <Menu {...args} open={open} onOpenChange={setOpen} trigger={<Button>Chat actions</Button>} />
      </div>
    );
  },
};

const itemStates = ['default', 'hover', 'pressed', 'keyboard focus', 'disabled'] as const;
type ItemState = (typeof itemStates)[number];
const stateClass: Record<ItemState, string | undefined> = {
  default: undefined,
  hover: 'is-hover',
  pressed: 'is-pressed',
  'keyboard focus': 'is-focus',
  disabled: undefined,
};

function itemCell(kind: 'plain' | 'rich' | 'danger', state: ItemState) {
  return (
    <Menu
      inline
      label={`${kind} item, ${state}`}
      items={[
        {
          id: 'item',
          label: kind === 'danger' ? 'Remove org' : 'Open chat',
          description: kind === 'rich' ? 'Opens it in a new tab.' : undefined,
          icon: kind === 'danger' ? 'close' : 'chat',
          danger: kind === 'danger',
          disabled: state === 'disabled',
          className: stateClass[state],
        },
      ]}
    />
  );
}

function ItemGrid() {
  return (
    <StateGrid
      states={itemStates}
      rows={(['plain', 'rich', 'danger'] as const).map((kind) => ({ label: kind, render: (s: ItemState) => itemCell(kind, s) }))}
    />
  );
}

export const StateGridStory: Story = { name: 'State grid', render: () => <ItemGrid /> };

function Variants() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-24)', alignItems: 'flex-start' }}>
      <Menu inline label="Plain" items={addItems} />
      <Menu inline label="Rich" items={orgItems} />
      <Menu inline label="With a danger item last" items={mixedItems} />
    </div>
  );
}

export const VariantsStory: Story = { name: 'Variants: plain, rich, danger last after a separator', render: () => <Variants /> };

const choiceItems: MenuEntry[] = [
  {
    id: 'sort',
    group: 'Sort by',
    items: [
      { id: 'recent', label: 'Most recent', description: 'The newest changes come first.', checked: true },
      { id: 'name', label: 'Name', description: 'Alphabetical order, A to Z.', checked: false },
      { id: 'size', label: 'Size', checked: false },
    ],
  },
];

/** The label of a radio item with a description is `font.ui-strong`; without one it stays `font.ui`. */
export const RadioWithDescription: Story = {
  name: 'Radio items with a description',
  render: () => <Menu inline label="Sort by" items={choiceItems} />,
};

/** Opens to the right of the trigger, top aligned, `space.8` away: the org rail add tile. */
export const PlacementRight: Story = {
  name: 'Placement right',
  args: { placement: 'right', defaultOpen: true },
  render: (args) => (
    <div style={{ minHeight: 200 }}>
      <Menu {...args} items={addItems} trigger={<IconButton label="Add org"><Icon name="plus" size={20} /></IconButton>} />
    </div>
  ),
};

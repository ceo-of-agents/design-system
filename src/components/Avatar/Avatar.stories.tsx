import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid } from '../_internal/controls-story-kit';
import { lookNames } from '../../looks';
import { Avatar } from './Avatar';
import type { AvatarSize } from './Avatar';
import { Icon } from '../Icon/Icon';
import { OrgTile } from './OrgTile';

const meta: Meta<typeof Avatar> = {
  title: 'Components/Avatar',
  tags: ['autodocs'],
  component: Avatar,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'People are circles: the CEO is soft neutral, the chief of staff is ink. A department is a rounded square filled with its look and drawn with a 1 px avatar border; a custom colour is drawn as given with an ink or paper glyph chosen by contrast. A picture wins over an icon, and an icon over initials. Violet and teal never fill an avatar.',
      },
    },
  },
  args: { name: 'Design', kind: 'department', size: 40, look: 'blue', decorative: false },
  argTypes: {
    kind: { control: 'inline-radio', options: ['person', 'cos', 'department', 'org'] },
    size: { control: 'inline-radio', options: [16, 20, 24, 28, 40, 96] },
    look: { control: 'select', options: lookNames },
    icon: { control: 'select', options: [undefined, 'chat', 'settings', 'skills', 'org-chart'] },
  },
};
export default meta;
type Story = StoryObj<typeof Avatar>;

export const Playground: Story = {};

const sizes: AvatarSize[] = [16, 20, 24, 28, 40, 96];

function Grid() {
  return (
    <StateGrid
      states={sizes.map(String) as readonly string[]}
      rows={[
          { label: 'CEO', render: (s: string) => <Avatar name="Ada Park" size={Number(s) as AvatarSize} /> },
          { label: 'Chief of staff', render: (s: string) => <Avatar kind="cos" name="Sam Lee" size={Number(s) as AvatarSize} /> },
          { label: 'Org tile', render: (s: string) => <Avatar kind="org" name="Harbor Studio" size={Number(s) as AvatarSize} /> },
          {
            label: 'Department, icon',
            render: (s: string) => <Avatar kind="department" look="navy" icon="chat" name="Support" size={Number(s) as AvatarSize} />,
          },
          {
            label: 'Custom colour, light',
            render: (s: string) => <Avatar kind="department" color="#F5D0A9" name="Sales" size={Number(s) as AvatarSize} />,
          },
          {
            label: 'Custom colour, dark',
            render: (s: string) => <Avatar kind="department" color="#1F4D3A" name="Finance" size={Number(s) as AvatarSize} />,
          },
        ...lookNames.map((look) => ({
          label: `Look ${look}`,
          render: (s: string) => <Avatar kind="department" look={look} name="Design" size={Number(s) as AvatarSize} />,
        })),
      ]}
    />
  );
}

export const StateGridStory: Story = { name: 'Size and kind grid', render: () => <Grid /> };

function OrgTiles() {
  const states = ['default', 'hover', 'active', 'focus-visible'] as const;
  const cls = (s: string) => (s === 'hover' ? 'is-hover' : s === 'focus-visible' ? 'is-focus' : undefined);
  return (
    <StateGrid
      states={states}
      rows={[
        { label: 'Org tile', render: (s: string) => <OrgTile name="Harbor Studio" active={s === 'active'} className={cls(s)} /> },
        {
          label: 'With waiting count and working dot',
          render: (s: string) => (
            <OrgTile name="Harbor Studio" label="Harbor Studio, 4 waiting on you" count={4} busy active={s === 'active'} className={cls(s)} />
          ),
        },
        { label: 'Add tile', render: (s: string) => <OrgTile name="Add organisation" add className={cls(s)} /> },
      ]}
    />
  );
}

export const OrgTileStates: Story = {
  name: 'Org tile states',
  parameters: { layout: 'fullscreen' },
  render: () => <OrgTiles />,
};

export const IconNodeAndButton: Story = {
  name: 'Icon node and button',
  parameters: { docs: { description: { story: '`iconNode` draws any icon instead of initials. `onClick` with `label` makes the avatar a button.' } } },
  render: () => (
    <div style={{ display: 'flex', gap: 'var(--space-16)', alignItems: 'center' }}>
      <Avatar kind="department" name="Design" look="blue" size={40} iconNode={<Icon name="alert" size={16} />} />
      <Avatar kind="department" name="Design" look="blue" size={40} onClick={() => undefined} label="Open the look of Design" />
    </div>
  ),
};

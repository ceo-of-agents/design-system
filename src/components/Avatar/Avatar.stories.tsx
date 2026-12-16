import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Avatar } from './Avatar';
import type { AvatarKind, AvatarSize } from './Avatar';

const meta: Meta<typeof Avatar> = {
  title: 'Components/Avatar',
  component: Avatar,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A person (circle), a department (rounded square) or an organisation tile, in sizes 20, 24, 28, 40 and 96. Image or initials; never violet or teal. The busy dot is the live teal dot with a ring. Radius follows size, concentric with the container.',
      },
    },
  },
  args: { name: 'Ada Park', kind: 'person', size: 40, busy: false, busyText: 'Working', tone: 'soft' },
  argTypes: {
    kind: { control: 'inline-radio', options: ['person', 'department', 'org'] },
    size: { control: 'inline-radio', options: [20, 24, 28, 40, 96] },
    tone: { control: 'inline-radio', options: ['soft', 'ink'] },
  },
};
export default meta;
type Story = StoryObj<typeof Avatar>;

export const Playground: Story = {};

const sizes: AvatarSize[] = [20, 24, 28, 40, 96];
const kinds: Array<[string, AvatarKind, string, 'soft' | 'ink']> = [
  ['Person', 'person', 'Ada Park', 'soft'],
  ['Person, ink', 'person', 'Ada Park', 'ink'],
  ['Department', 'department', 'Design', 'soft'],
  ['Org tile', 'org', 'Northwind', 'soft'],
];

function Grid() {
  return (
    <>
      <StateGrid
        states={sizes.map(String) as readonly string[]}
        rows={kinds.map(([label, kind, name, tone]) => ({
          label,
          render: (s: string) => <Avatar kind={kind} name={name} tone={tone} size={Number(s) as AvatarSize} />,
        }))}
      />
      <StateGrid
        states={['40', '28', '24'] as const}
        rows={[
          { label: 'Busy person', render: (s: string) => <Avatar name="Ada Park" size={Number(s) as AvatarSize} busy busyText="Working" /> },
          { label: 'Busy department', render: (s: string) => <Avatar kind="department" name="Design" size={Number(s) as AvatarSize} busy busyText="Working" /> },
          { label: 'Busy org tile', render: (s: string) => <Avatar kind="org" name="Northwind" size={Number(s) as AvatarSize} busy busyText="Working" /> },
        ]}
      />
    </>
  );
}

export const StateGridStory: Story = { name: 'Size and kind grid', render: () => <Grid /> };

export const BothThemes: Story = {
  name: 'Grid, light and dark',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <ThemeSplit>
      <Grid />
    </ThemeSplit>
  ),
};

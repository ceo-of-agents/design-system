import type { Meta, StoryObj } from '@storybook/react';
import { Logo } from './Logo';
import type { LogoSize } from './Logo';

const meta: Meta<typeof Logo> = {
  title: 'Components/Logo',
  tags: ['autodocs'],
  component: Logo,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The flat logo mark, drawn straight on the page with no tile. Four sizes, each a size token: 32 (the minimum), 40, 48 on the welcome screen and 64 at display size. Decorative unless given a label. The mark is brand artwork: its colours do not change with the theme.',
      },
    },
  },
  args: { size: 48 },
  argTypes: { size: { control: 'inline-radio', options: [32, 40, 48, 64] } },
};
export default meta;
type Story = StoryObj<typeof Logo>;

export const Playground: Story = {};

const sizes: LogoSize[] = [32, 40, 48, 64];
export const Sizes: Story = {
  render: () => (
    <div style={{ display: 'flex', alignItems: 'end', gap: 'var(--space-24)' }}>
      {sizes.map((s) => (
        <Logo key={s} size={s} />
      ))}
    </div>
  ),
};

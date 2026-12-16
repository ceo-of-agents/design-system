import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Badge, Counter, Dot } from './Badge';
import type { BadgeTone, DotStatus } from './Badge';

const meta: Meta<typeof Counter> = {
  title: 'Components/Badge, Counter, Dot',
  component: Counter,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Small signs for attention. Violet (`you`) means something waits for you; teal (`live`) means an agent is working; grey is neutral. A counter caps at 99+ and uses tabular figures. A dot is decorative unless it has hidden text: always pair it with visible words. Status dots use the status colours, and info is grey.',
      },
    },
  },
  args: { count: 3, max: 99, tone: 'you', hiddenText: 'waiting', ring: false },
  argTypes: { tone: { control: 'inline-radio', options: ['you', 'soft', 'neutral'] } },
};
export default meta;
type Story = StoryObj<typeof Counter>;

export const Playground: Story = {};

const tones: BadgeTone[] = ['you', 'soft', 'neutral'];
const statuses: DotStatus[] = ['success', 'warning', 'danger', 'info'];

function Grid() {
  return (
    <>
      <StateGrid
        states={['1', '12', '99', '120'] as const}
        rows={tones.map((tone) => ({
          label: `Counter ${tone}`,
          render: (n: string) => <Counter count={Number(n)} tone={tone} hiddenText="waiting" />,
        }))}
      />
      <StateGrid
        states={['md', 'sm', 'md with ring'] as const}
        rows={[
          ...(['live', 'you', 'neutral'] as const).map((variant) => ({
            label: `Dot ${variant}`,
            render: (s: string) => <Dot variant={variant} size={s === 'sm' ? 'sm' : 'md'} ring={s.includes('ring')} />,
          })),
          ...statuses.map((status) => ({
            label: `Dot status ${status}`,
            render: (s: string) => <Dot variant="status" status={status} size={s === 'sm' ? 'sm' : 'md'} ring={s.includes('ring')} />,
          })),
        ]}
      />
      <Badge tone="neutral">New</Badge>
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

import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { Card, InteractiveCard } from './Card';

const meta: Meta<typeof Card> = {
  title: 'Molecules/Card',
  tags: ['autodocs'],
  component: Card,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The one content surface: raised, one hairline edge, no shadow, radius `lg`. `Card` is static (an `article` or `section` with a heading). `InteractiveCard` makes the whole card one `button` or `a`, with no interactive children: hover darkens the edge, focus draws the ring outside, selection is a 2 px ring plus a cue in the content. The soft variant is the tip box: `bg.soft`, no edge. Never nest a card in a card.',
      },
    },
  },
  args: { title: 'Weekly summary', children: 'Three items moved this week. Two are waiting on you.' },
  argTypes: { soft: { control: 'boolean' }, compact: { control: 'boolean' }, as: { control: 'inline-radio', options: ['article', 'section'] } },
};
export default meta;
type Story = StoryObj<typeof Card>;

export const Playground: Story = {};

const states = ['default', 'hover', 'focus-visible', 'selected', 'disabled'] as const;
type State = (typeof states)[number];
const cls = (s: State) => (s === 'hover' ? 'is-hover' : s === 'focus-visible' ? 'is-focus' : undefined);

function Grid() {
  return (
    <>
      <StateGrid
        states={['default', 'soft', 'compact'] as const}
        rows={[
          {
            label: 'Static',
            render: (s: string) => (
              <Card title="Weekly summary" soft={s === 'soft'} compact={s === 'compact'} style={{ width: 'calc(var(--size-avatar-96) * 2)' }} actions={<Button size="sm">Open</Button>}>
                Three items moved this week.
              </Card>
            ),
          },
        ]}
      />
      <StateGrid
        states={states}
        rows={[
          {
            label: 'Interactive',
            render: (s: State) => (
              <InteractiveCard
                title="Sam (Engineering)"
                className={cls(s)}
                selected={s === 'selected'}
                disabled={s === 'disabled'}
                style={{ width: 'calc(var(--size-avatar-96) * 1.75)' }}
              >
                {s === 'selected' ? (
                  <>
                    <Icon name="check" size={12} /> Selected
                  </>
                ) : (
                  'Builds and ships.'
                )}
              </InteractiveCard>
            ),
          },
          {
            label: 'Interactive, soft',
            render: (s: State) => (
              <InteractiveCard
                title="Riley (Design)"
                soft
                className={cls(s)}
                selected={s === 'selected'}
                disabled={s === 'disabled'}
                style={{ width: 'calc(var(--size-avatar-96) * 1.75)' }}
              >
                Brand and visuals.
              </InteractiveCard>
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

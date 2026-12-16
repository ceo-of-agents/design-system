import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Glyph } from '../_internal/glyphs';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { Badge, Counter, Dot } from './Badge';
import type { BadgeTone } from './Badge';

const meta: Meta<typeof Counter> = {
  title: 'Components/Badge, Counter, Dot',
  component: Counter,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Small signs for attention. The violet counter means something waits for you and scales in when the count changes; grey is neutral. A counter caps at 99+ and uses tabular figures; badges are hidden from assistive technology and are not live regions, so the parent control carries the count in its accessible name (for example "Inbox, 3 new"). Announcing new arrivals belongs to a notification, not to the badge. The teal dot means an agent is working, and nothing else: it is static and never pulses.',
      },
    },
  },
  args: { count: 3, max: 99, tone: 'you', ring: false },
  argTypes: { tone: { control: 'inline-radio', options: ['you', 'soft', 'neutral'] } },
};
export default meta;
type Story = StoryObj<typeof Counter>;

export const Playground: Story = {};

const tones: BadgeTone[] = ['you', 'soft', 'neutral'];

function Grid() {
  return (
    <>
      <StateGrid
        states={['1', '12', '99', '120'] as const}
        rows={tones.map((tone) => ({
          label: `Counter ${tone}`,
          render: (n: string) => <Counter count={Number(n)} tone={tone} />,
        }))}
      />
      <StateGrid
        states={['md', 'sm', 'md with ring'] as const}
        rows={[
          {
            label: 'Dot live',
            render: (s: string) => <Dot size={s === 'sm' ? 'sm' : 'md'} ring={s.includes('ring')} label="Working" />,
          },
        ]}
      />
      <Badge tone="neutral">3</Badge>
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

function PopDemo() {
  const [count, setCount] = useState(2);
  return (
    <div style={{ display: 'flex', gap: 'var(--space-12)', alignItems: 'center' }}>
      <Counter count={count} />
      <Button onClick={() => setCount(count + 1)}>Add one waiting item</Button>
    </div>
  );
}

export const PopOnChange: Story = { name: 'Pop on change', render: () => <PopDemo /> };

function OnControlDemo() {
  const count = 3;
  return (
    <span style={{ position: 'relative', display: 'inline-flex' }}>
      <IconButton label={`Inbox, ${count} new`}>
        <Glyph name="search" />
      </IconButton>
      <Counter count={count} ring style={{ position: 'absolute', top: 0, right: 0 }} />
    </span>
  );
}

export const OnAControl: Story = {
  name: 'On a control (the name carries the count)',
  parameters: {
    docs: {
      description: {
        story:
          'The counter is `aria-hidden` and silent. The button it sits on is named "Inbox, 3 new", so a screen reader gets the count from the name.',
      },
    },
  },
  render: () => <OnControlDemo />,
};

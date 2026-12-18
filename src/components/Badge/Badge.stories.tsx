import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { StateGrid } from '../_internal/controls-story-kit';
import { Glyph } from '../_internal/glyphs';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { Counter, Dot } from './Badge';
import type { BadgeTone } from './Badge';

const meta: Meta<typeof Counter> = {
  title: 'Components/Badge, Counter, Dot',
  tags: ['autodocs'],
  component: Counter,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Small signs for attention. The violet counter means something waits for you: it pops once when its count rises or the badge appears, and crossfades when the count falls. It never loops; grey is neutral and still. A counter caps at 99+ and uses tabular figures; badges are hidden from assistive technology and are not live regions, so the parent control carries the count in its accessible name (for example "Inbox, 3 new"). Announcing new arrivals belongs to a notification, not to the badge. The teal dot means an agent is working, and nothing else: while `live` it breathes (the dot stays steady and a teal halo grows and fades around it on the shared 1600 ms rhythm); a dot that is not live stays still, and violet never pulses. With reduced motion the pop is a one-frame fade and the live dot is steady, with no halo.',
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
            label: 'Dot live (breathes)',
            render: (s: string) => <Dot live size={s === 'sm' ? 'sm' : 'md'} ring={s.includes('ring')} label="Working" />,
          },
          {
            label: 'Dot not live (still)',
            render: (s: string) => <Dot size={s === 'sm' ? 'sm' : 'md'} ring={s.includes('ring')} label="Idle" />,
          },
        ]}
      />
    </>
  );
}

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

function PopDemo() {
  const [count, setCount] = useState(2);
  return (
    <div style={{ display: 'flex', gap: 'var(--space-12)', alignItems: 'center' }}>
      <Counter count={count} />
      <Button onClick={() => setCount(count + 1)}>Add one waiting item</Button>
      <Button variant="ghost" onClick={() => setCount(Math.max(0, count - 1))}>Resolve one</Button>
      <Button variant="ghost" onClick={() => setCount(0)}>Clear all</Button>
    </div>
  );
}

export const PopOnChange: Story = {
  name: 'Pop on rise, crossfade on fall (replay with the buttons)',
  parameters: {
    docs: {
      description: {
        story: 'Add one: the count rises and the badge pops once. Resolve one: the count falls and crossfades. From zero the badge appears with a pop. Nothing loops.',
      },
    },
  },
  render: () => <PopDemo />,
};

export const LiveDot: Story = {
  name: 'Live dot (breathes on the shared rhythm)',
  parameters: {
    docs: {
      description: {
        story: 'Three live dots started at different moments breathe in step: all live loops share one phase. Toggle reduced motion in your system settings to see the steady dot with no halo.',
      },
    },
  },
  render: () => (
    <div style={{ display: 'flex', gap: 'var(--space-24)', alignItems: 'center' }}>
      <Dot live label="Working" />
      <Dot live size="sm" label="Working" />
      <Dot label="Idle" />
    </div>
  ),
};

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

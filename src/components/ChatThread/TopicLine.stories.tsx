import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { ForceState } from '../_internal/overlay-story-kit';
import { TopicLine } from './ChatParts';

const meta: Meta<typeof TopicLine> = {
  title: 'Organisms/TopicLine',
  tags: ['autodocs'],
  component: TopicLine,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'One sticky line at the top of a thread, `size.topicline` high and centred: the period, a slash and the topic title. The title is a link-styled button that calls `onJumpToTopicStart`; the host scrolls to the topic\'s chapter marker and flashes it, and the line stays. It has no role and no live region, because it changes as the thread scrolls. Keyboard focus draws the ring inset, since an outer ring would be clipped by the line. When the topic changes the text crossfades; with reduced motion it changes at once.',
      },
    },
  },
  args: {
    prefix: 'Topic in view: ',
    period: '16-18 Dec',
    title: 'Price for the beta',
    jumpLabel: 'Go to the start of this topic: Price for the beta',
  },
};
export default meta;
type Story = StoryObj<typeof TopicLine>;

const column = { width: 'var(--size-chat-max)', maxWidth: '100%', background: 'var(--color-bg-page)' } as const;

export const Default: Story = { render: (args) => <div style={column}><TopicLine {...args} /></div> };

export const Hover: Story = {
  render: (args) => (
    <div style={column}>
      <ForceState state="hover">
        <TopicLine {...args} />
      </ForceState>
    </div>
  ),
};

/** Under 720 wide the host adds `is-compact`: the line takes the compact gutter, like the thread. */
export const Compact: Story = {
  render: (args) => (
    <div style={column}>
      <TopicLine {...args} className="is-compact" />
    </div>
  ),
};

/** The ring is drawn inside the 36 px line. */
export const FocusVisible: Story = {
  name: 'Focus-visible',
  render: (args) => (
    <div style={column}>
      <ForceState state="focus">
        <TopicLine {...args} />
      </ForceState>
    </div>
  ),
};

/** A long title is cut with an ellipsis and keeps its full text in the native title. */
export const LongTitle: Story = {
  name: 'Long title in a narrow column',
  render: (args) => (
    <div style={{ ...column, width: 'var(--size-popover)' }}>
      <TopicLine {...args} period="16 Dec" title="Flat price for the beta, seat count and the refund terms" jumpLabel="Go to the start of this topic: Flat price for the beta, seat count and the refund terms" />
    </div>
  ),
};

const topics = [
  { period: '16-18 Dec', title: 'Price for the beta' },
  { period: '19 Dec', title: 'Launch checklist' },
  { period: '20-22 Dec', title: 'Hiring a designer' },
];

function Changing() {
  const [index, setIndex] = useState(0);
  const topic = topics[index]!;
  const [jumps, setJumps] = useState(0);
  return (
    <div style={{ display: 'grid', gap: 'var(--space-16)' }}>
      <div style={column}>
        <TopicLine
          prefix="Topic in view: "
          period={topic.period}
          title={topic.title}
          jumpLabel={`Go to the start of this topic: ${topic.title}`}
          onJumpToTopicStart={() => setJumps(jumps + 1)}
        />
      </div>
      <p>The title was pressed {jumps} times. The host scrolls to the chapter marker and flashes it.</p>
      <button type="button" onClick={() => setIndex((index + 1) % topics.length)}>
        Next topic
      </button>
    </div>
  );
}

/** Press "Next topic": the text crossfades. With reduced motion it changes at once. */
export const TopicChange: Story = { name: 'Topic change', render: () => <Changing /> };

function Leaving({ overlaid = false }: { overlaid?: boolean }) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ display: 'grid', gap: 'var(--space-16)' }}>
      <div style={column}>
        <TopicLine open={open} overlaid={overlaid} prefix="Topic in view: " period="16-18 Dec" title="Price for the beta" jumpLabel="Go to the start of this topic: Price for the beta" />
        <p style={{ margin: 0 }}>The thread starts here. Its first row moves up as the line folds away.</p>
      </div>
      <button type="button" onClick={() => setOpen(!open)}>
        {open ? 'Take the line away' : 'Bring it back'}
      </button>
    </div>
  );
}

/** Press "Take the line away": it fades and rises (fast, exit), then its 36 px folds to nothing (fold, move). Press again while it leaves and it fades back in. One frame under reduced motion. */
export const Exit: Story = { name: 'Exit (fade, then fold)', render: () => <Leaving /> };

/** The line floats over the thread (`overlaid`), so it takes no space and leaving skips the fold. */
export const ExitOverlaid: Story = { name: 'Exit, overlaid (no fold)', render: () => <Leaving overlaid /> };

import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { FocusView } from './FocusView';
import { sampleItems, sampleLabels } from './sample';

const meta: Meta<typeof FocusView> = {
  title: 'Organisms/FocusView',
  tags: ['autodocs'],
  component: FocusView,
  globals: { theme: 'dark' },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The "Waiting on you" focus view: a modal sheet with one slide per item. Left, Right, Home and End move between items (only from the slide, never while an option has focus); a polite status reads the open item. The footer holds the item\'s actions, then the hint or, after an action starts, the undo strip with a bar draining along the top edge. "Answer" and "Reply" do not take text: they hand the item to the chat. The sheet has one primary button. Opening and closing use the dialog motion; under reduced motion every move is a one-frame fade.',
      },
    },
  },
  args: { labels: sampleLabels, items: sampleItems, onClose: () => undefined },
  argTypes: { fallbackFocus: { control: false } },
};
export default meta;
type Story = StoryObj<typeof FocusView>;

export const Playground: Story = {
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    const [index, setIndex] = useState(0);
    return (
      <div style={{ padding: 'var(--space-24)' }}>
        <Button onClick={() => setOpen(true)}>Open focus view</Button>
        <FocusView {...args} open={open} index={index} onIndexChange={setIndex} onClose={() => setOpen(false)} onReply={() => setOpen(false)} />
      </div>
    );
  },
};

function Inline({ start = 0, items = sampleItems }: { start?: number; items?: typeof sampleItems }) {
  const [index, setIndex] = useState(start);
  return <FocusView inline open items={items} labels={sampleLabels} index={index} onIndexChange={setIndex} onClose={() => undefined} />;
}

export const Approve: Story = { render: () => <Inline /> };
export const DecideWithOptions: Story = { render: () => <Inline start={1} /> };
export const Task: Story = { render: () => <Inline start={2} /> };
export const Empty: Story = { render: () => <Inline items={[]} /> };

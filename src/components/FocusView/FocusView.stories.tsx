import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { MarkdownBody } from '../MarkdownBody/MarkdownBody';
import { FocusView } from './FocusView';
import { sampleItems, sampleLabels } from './sample';

const meta: Meta<typeof FocusView> = {
  title: 'Organisms/FocusView',
  tags: ['autodocs'],
  component: FocusView,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The "Waiting on you" focus view: a modal sheet with one slide per item. Left, Right, Home and End move between items (only from the slide, never while an option has focus); a polite status reads the open item. The footer holds the item\'s actions, then the hint or, after an action starts, the undo strip with a bar draining along the top edge. "Answer" and "Reply" do not take text: they hand the item to the chat. Opening and closing use the dialog motion. Moving to another item slides the old slide out towards the side it came from while it fades (fast) and the new one in (base); an approve leaves the footer strip fading in over the actions, and the last item leaves an empty line whose check draws once, then a Close button that fades in. Under reduced motion every move is a one-frame fade, no slide, and the undo bar is not animated.',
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

function Inline({ start = 0, items = sampleItems, onTagClick }: { start?: number; items?: typeof sampleItems; onTagClick?: () => void }) {
  const [index, setIndex] = useState(start);
  return <FocusView inline open items={items} labels={sampleLabels} index={index} onIndexChange={setIndex} onClose={() => undefined} onTagClick={onTagClick} />;
}

export const Approve: Story = { render: () => <Inline /> };
export const DecideWithOptions: Story = { render: () => <Inline start={1} /> };
export const Task: Story = { render: () => <Inline start={2} /> };
const tagged = (name: string, color: 'pink' | 'navy' | undefined) => sampleItems.map((item) => ({ ...item, tagLabel: name, tagColor: color, tagActionLabel: `Open stream: ${name}` }));

export const TagButton: Story = {
  parameters: { docs: { description: { story: '`tagLabel` is a second chip, after the kind chip. With `tagActionLabel` and `onTagClick` it is a button that opens what it names, filled by `tagColor`.' } } },
  render: () => <Inline items={tagged('Holiday website launch', 'pink')} onTagClick={() => undefined} />,
};
export const TagButtonLongName: Story = {
  name: 'Tag button, long name',
  parameters: { docs: { description: { story: 'The full name always shows and wraps.' } } },
  render: () => <Inline items={tagged('Rinnovo del contratto con i fornitori di zona e delle condizioni di consegna per tutto il prossimo anno', 'navy')} onTagClick={() => undefined} />,
};
export const Empty: Story = { render: () => <Inline items={[]} /> };

export const ApproveAllSequence: Story = {
  name: 'Approve sequence, last item',
  parameters: {
    docs: {
      description: {
        story:
          'Approve an item: the footer strip with Undo and the draining bar replace the actions, and the slide moves on (the item has left the deck). Approve the last one and the empty line appears, its check draws. "Replay" restores the deck.',
      },
    },
  },
  render: function Render() {
    const [items, setItems] = useState(sampleItems);
    const [index, setIndex] = useState(0);
    return (
      <div>
        <div style={{ padding: 'var(--space-8) var(--space-16)' }}>
          <Button
            size="sm"
            variant="quiet"
            onClick={() => {
              setItems(sampleItems);
              setIndex(0);
            }}
          >
            Replay
          </Button>
        </div>
        <FocusView
          inline
          open
          items={items}
          labels={sampleLabels}
          index={index}
          onIndexChange={setIndex}
          onClose={() => undefined}
          onAction={(item) => setItems((all) => all.filter((x) => x.id !== item.id))}
          onUndo={(item) => setItems((current) => sampleItems.filter((x) => x.id === item.id || current.some((y) => y.id === x.id)))}
        />
      </div>
    );
  },
};

export const WithCloseAndRichText: Story = {
  name: 'Close button, answer hook, rich text',
  parameters: { docs: { description: { story: '`closeButton` draws a Close icon button top right on the title line; `onAnswer` is separate from `onReply` (it falls back to it); `item.text` takes rendered content such as inline links; an empty context or recommendation draws no heading.' } } },
  render: function Render() {
    const [index, setIndex] = useState(0);
    const items = sampleItems.map((it, i) => (i === 0 ? { ...it, text: <>Read <a href="#note">the note</a> first.</> } : it));
    return <FocusView inline open closeButton items={items} labels={sampleLabels} index={index} onIndexChange={setIndex} onClose={() => undefined} onAnswer={() => undefined} onReply={() => undefined} />;
  },
};

export const RichTitle: Story = {
  name: 'Rich title',
  parameters: { docs: { description: { story: '`titleContent` shows inline Markdown content (bold, inline code, links) in the title; `title` stays the plain text for the slide name.' } } },
  render: function Render() {
    const [index, setIndex] = useState(0);
    const items = sampleItems.map((it, i) => (i === 0 ? { ...it, titleContent: <MarkdownBody inline>Approve the <strong>launch</strong> copy in <code>notes.md</code></MarkdownBody> } : it));
    return <FocusView inline open items={items} labels={sampleLabels} index={index} onIndexChange={setIndex} onClose={() => undefined} onReply={() => undefined} />;
  },
};
export const DecisionCardMissing: Story = {
  parameters: { docs: { description: { story: '`decisionMissing` says a decide item has no card in the queue, without needing a full `decision`.' } } },
  render: () => {
    const { decision: _unused, ...bare } = sampleItems[1]!;
    void _unused;
    return <Inline items={[{ ...bare, decisionMissing: 'The decision card for this item is not in the decision queue.' }]} />;
  },
};
export const LongOptionText: Story = {
  parameters: { docs: { description: { story: 'Long Italian option texts wrap inside the row, with the Recommended badge on the first line. The dialog never scrolls sideways and the content starts at the top.' } } },
  render: () => {
    const base = sampleItems[1]!;
    const long: typeof base = {
      ...base,
      title: 'Quando pubblicare la nuova versione',
      options: [
        { key: 'A', label: 'Pubblicare subito la versione stabile su tutti i canali e avvisare tutti i clienti con un messaggio dedicato, senza attendere la conferma finale del team legale' },
        { key: 'B', label: 'Aspettare la prossima settimana, così da completare i test su tutti i sistemi operativi supportati e correggere gli ultimi problemi segnalati dai collaudatori' },
        { key: 'C', label: 'Non pubblicare' },
      ],
    };
    return <Inline items={[long]} />;
  },
};

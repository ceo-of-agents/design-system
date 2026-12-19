import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Button } from '../Button/Button';
import { StateGrid } from '../_internal/controls-story-kit';
import { TabStrip } from './TabStrip';
import type { TabStripItem } from './TabStrip';

const meta: Meta<typeof TabStrip> = {
  title: 'Organisms/TabStrip',
  tags: ['autodocs'],
  component: TabStrip,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The open chats above the thread: one tab for the chief of staff (no close) and one per department chat. Only the busy dot is coloured. Tabs grow to their label up to a maximum, shrink with an ellipsis inside the pill down to a minimum, and then the strip scrolls sideways: there is no overflow menu, no new-tab button and no reordering. A new tab grows its width (fold, move) and a closed tab collapses (fold); only the neighbouring tabs move to make room. Reduced motion: instant.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof TabStrip>;

const close = () => undefined;
const base: TabStripItem[] = [
  { value: 'cos', label: 'Nora (Chief of staff)' },
  { value: 'eng', label: 'Sam (Platform)', busy: true, busyLabel: 'Working', tooltip: 'Running the tests', closeLabel: 'Close Sam’s chat', onClose: close },
  { value: 'des', label: 'Ada (Design)', closeLabel: 'Close Ada’s chat', onClose: close },
];

function Demo({ tabs }: { tabs: TabStripItem[] }) {
  const [value, setValue] = useState('cos');
  return <TabStrip label="Open chats" tabs={tabs} value={value} onValueChange={setValue} />;
}

export const Default: Story = { render: () => <Demo tabs={base} /> };

export const OpenAndClose: Story = {
  name: 'Open and close tabs',
  parameters: { docs: { description: { story: 'Open a chat: its tab grows its width (fold, move). Close it: the tab collapses (fold) and its neighbours close the gap.' } } },
  render: function Render() {
    const [value, setValue] = useState('cos');
    const [count, setCount] = useState(0);
    const [extra, setExtra] = useState<string[]>([]);
    const tabs: TabStripItem[] = [
      ...base,
      ...extra.map((id, i) => ({
        value: id,
        label: `Mia (Research ${i + 1})`,
        closeLabel: `Close Mia ${i + 1}’s chat`,
        onClose: () => setExtra((all) => all.filter((x) => x !== id)),
      })),
    ];
    return (
      <div style={{ display: 'grid', gap: 'var(--space-12)' }}>
        <div>
          <Button
            size="sm"
            onClick={() => {
              setCount((n) => n + 1);
              setExtra((all) => [...all, `mia-${count}`]);
            }}
          >
            Open a chat
          </Button>
        </div>
        <TabStrip label="Open chats" tabs={tabs} value={value} onValueChange={setValue} />
      </div>
    );
  },
};

export const States: Story = {
  render: () => (
    <StateGrid
      states={['strip'] as const}
      rows={[
        { label: 'idle and busy', render: () => <Demo tabs={base} /> },
        {
          label: 'handing over',
          render: () => (
            <Demo tabs={base.map((t) => (t.value === 'eng' ? { ...t, handingOver: true, handingOverLabel: 'Handing over', tooltip: 'Handing over to Nora' } : t))} />
          ),
        },
        {
          label: 'overflow (scrolls)',
          render: () => (
            <div style={{ maxWidth: 'var(--size-popover)' }}>
              <Demo tabs={base} />
            </div>
          ),
        },
      ]}
    />
  ),
};

const longNames: TabStripItem[] = [
  { value: 'cos', label: 'Nora (Chief of staff)' },
  { value: 'a', label: 'Alexandria (Research and analysis)', closeLabel: 'Close Alexandria’s chat', onClose: close },
  { value: 'b', label: 'Bo (Ops)', closeLabel: 'Close Bo’s chat', onClose: close },
  { value: 'c', label: 'Christopher (Customer support)', busy: true, busyLabel: 'Working', tooltip: 'Answering a ticket', closeLabel: 'Close Christopher’s chat', onClose: close },
];

export const NarrowShrink: Story = {
  name: 'Narrow, long and short names',
  parameters: { docs: { description: { story: 'In a narrow strip the tabs shrink with an ellipsis inside their pill, the selected pill always wraps the label and the close button, and the strip scrolls only past the minimum width.' } } },
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-16)' }}>
      <div style={{ maxWidth: 'var(--size-popover)' }}><Demo tabs={longNames} /></div>
      <div style={{ maxWidth: 'var(--size-popover)' }}><Demo tabs={base} /></div>
    </div>
  ),
};

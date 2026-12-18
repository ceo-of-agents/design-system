import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { StateGrid } from '../_internal/controls-story-kit';
import { TabStrip } from './TabStrip';
import type { TabStripItem } from './TabStrip';

const meta: Meta<typeof TabStrip> = {
  title: 'Organisms/TabStrip',
  tags: ['autodocs'],
  component: TabStrip,
  globals: { theme: 'dark' },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The open chats above the thread: one tab for the chief of staff (no close) and one per department chat. Only the busy dot is coloured. Tabs keep their width up to a maximum and the strip scrolls sideways when they outgrow it: there is no overflow menu, no new-tab button and no reordering. A new tab grows in; the others only shift.',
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

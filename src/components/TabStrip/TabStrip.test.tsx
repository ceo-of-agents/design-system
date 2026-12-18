import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { TabStrip } from './TabStrip';
import type { TabStripItem } from './TabStrip';

const tabs = (over: Partial<Record<string, Partial<TabStripItem>>> = {}): TabStripItem[] => [
  { value: 'cos', label: 'Nora (Chief of staff)', ...over['cos'] },
  { value: 'eng', label: 'Sam (Platform)', busy: true, busyLabel: 'Working', closeLabel: "Close Sam's chat", onClose: () => undefined, ...over['eng'] },
  { value: 'des', label: 'Ada (Design)', closeLabel: "Close Ada's chat", onClose: () => undefined, ...over['des'] },
];

function Demo({ items, onClose }: { items: TabStripItem[]; onClose?: () => void }) {
  const [value, setValue] = useState('cos');
  return <TabStrip label="Chats" tabs={items.map((t) => (t.onClose && onClose ? { ...t, onClose } : t))} value={value} onValueChange={setValue} />;
}

describe('TabStrip', () => {
  it('draws a tablist with one tab per chat and a roving tab stop', () => {
    render(<Demo items={tabs()} />);
    expect(screen.getByRole('tablist', { name: 'Chats' })).toBeInTheDocument();
    expect(screen.getAllByRole('tab')).toHaveLength(3);
    expect(screen.getByRole('tab', { name: 'Nora (Chief of staff)' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /Sam/ })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('img', { name: 'Working' })).toBeInTheDocument();
  });

  it('gives the chief of staff no close button', () => {
    render(<Demo items={tabs()} />);
    expect(screen.queryByRole('button', { name: /Close Nora/ })).toBeNull();
    expect(screen.getAllByRole('button', { name: /Close/ })).toHaveLength(2);
  });

  it('moves with the arrow keys and wraps', async () => {
    render(<Demo items={tabs()} />);
    screen.getByRole('tab', { name: 'Nora (Chief of staff)' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: /Ada/ })).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: /Nora/ })).toHaveFocus();
  });

  it('removes the close button and shows a spinner while a chat hands over', () => {
    render(<Demo items={tabs({ eng: { handingOver: true, handingOverLabel: 'Handing over' } })} />);
    expect(screen.getByRole('img', { name: 'Handing over' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Working' })).toBeNull();
    expect(screen.queryByRole('button', { name: "Close Sam's chat" })).toBeNull();
  });

  it('calls onClose from the close button', async () => {
    const onClose = vi.fn();
    render(<Demo items={tabs()} onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: "Close Ada's chat" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('puts a handing-over spinner in the same slot as the busy dot, before the label', () => {
    render(
      <Demo
        items={tabs({ des: { handingOver: true, handingOverLabel: 'Handing over', closeLabel: undefined, onClose: undefined } })}
      />,
    );
    const busy = screen.getByRole('tab', { name: /Sam/ });
    const handing = screen.getByRole('tab', { name: /Ada/ });
    const dot = within(busy).getByRole('img', { name: 'Working' });
    const spinner = within(handing).getByRole('img', { name: 'Handing over' });
    // Same slot: each is a direct child of the tab, right before the label.
    expect(dot.parentElement).toBe(busy);
    expect(spinner.parentElement).toBe(handing);
    expect(dot.nextElementSibling).toHaveClass('ds-tab__label');
    expect(spinner.nextElementSibling).toHaveClass('ds-tab__label');
  });
});

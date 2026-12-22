import { useLayoutEffect, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import type { AnchorBox } from '../_internal/position';
import { SelectionAction } from './SelectionAction';

const meta: Meta<typeof SelectionAction> = {
  title: 'Molecules/SelectionAction',
  component: SelectionAction,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The floating bar for a text selection: one Reply button, or a sentence with no button. It is centred 8 px over the first line of the selection, goes under the last line when there is no room above, and stays 8 px inside its container. It never takes focus by itself and a press on it keeps the selection. The app detects the selection, passes the boxes of its first and last line, binds the shortcut and hides the bar.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof SelectionAction>;

interface DemoProps {
  /** Lines of text above the selected ones: 0 leaves no room over them. */
  before?: number;
  align?: 'start' | 'center' | 'end';
  message?: string;
}

/** A column with two marked lines that stand in for a selection. */
function Demo({ before = 3, align = 'start', message }: DemoProps) {
  const column = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLSpanElement>(null);
  const last = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<{ container: Element; anchor: AnchorBox; endAnchor: AnchorBox } | null>(null);
  useLayoutEffect(() => {
    if (!column.current || !first.current || !last.current) return;
    setState({ container: column.current, anchor: first.current.getBoundingClientRect(), endAnchor: last.current.getBoundingClientRect() });
  }, []);
  const content = state
    ? { open: true, anchor: state.anchor, endAnchor: state.endAnchor, container: state.container }
    : { open: false, anchor: null };
  return (
    <div ref={column} style={{ display: 'grid', justifyItems: align, alignContent: 'start', minHeight: 'calc(var(--space-96) * 2)', font: 'var(--font-body)', color: 'var(--color-text-primary)' }}>
      {Array.from({ length: before }, (_, i) => (
        <span key={i}>Notes from the planning call, line {i + 1}.</span>
      ))}
      <span ref={first} style={{ background: 'var(--color-bg-selected)' }}>The launch moves to Friday.</span>
      <span ref={last} style={{ background: 'var(--color-bg-selected)' }}>The copy stays as it is.</span>
      {message ? <SelectionAction {...content} message={message} /> : <SelectionAction {...content} label="Reply" shortcut="⌘⇧R" onReply={() => {}} />}
    </div>
  );
}

export const AboveTheFirstLine: Story = { render: () => <Demo /> };
export const BelowTheLastLine: Story = { name: 'Below the last line (no room above)', render: () => <Demo before={0} /> };
export const AtTheStartEdge: Story = { render: () => <Demo align="start" /> };
export const AtTheEndEdge: Story = { render: () => <Demo align="end" /> };
export const Centred: Story = { render: () => <Demo align="center" /> };
export const TwoMessages: Story = { name: 'Selection over two messages (sentence, no button)', render: () => <Demo message="Select text in one message to reply" /> };

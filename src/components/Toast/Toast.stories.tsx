import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { Dialog } from '../Dialog/Dialog';
import { Lightbox } from '../Lightbox/Lightbox';
import { StateGrid } from '../_internal/controls-story-kit';
import { ForceState } from '../_internal/overlay-story-kit';
import type { ForcedState } from '../_internal/overlay-story-kit';
import { Toast, ToastStack } from './Toast';
import type { ToastData, ToastTone } from './Toast';

const meta: Meta<typeof Toast> = {
  title: 'Molecules/Toast',
  tags: ['autodocs'],
  component: Toast,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A short answer to an action, always on the overlay surface (`bg.overlay`, `shadow.lg`): the body is never coloured, only the success check and the error alert mark carry a status hue. Plain and success toasts are `role="status"`; errors are `role="alert"` and stay until dismissed. A toast with an action stays at least the undo duration (4 s), and every toast pauses while hovered or focused. `ToastStack` is the region: bottom right, newest nearest the edge, at most three at a time. It renders at the end of `document.body`, so its buttons work over an open `Dialog` or `Lightbox` too; Tab reaches them after the layer\'s own.',
      },
    },
  },
  args: { tone: 'success', children: 'Approved', actionLabel: 'Undo', dismissLabel: 'Dismiss' },
  argTypes: { tone: { control: 'inline-radio', options: ['plain', 'success', 'error', 'notice'] } },
};
export default meta;
type Story = StoryObj<typeof Toast>;

export const Playground: Story = {};

/** A title and a description: the mark sits on the title line, whatever the length of the description. A single wrapping sentence puts it on the last line. */
export const TwoLines: Story = {
  name: 'Two lines (title and description)',
  args: { tone: 'success', actionLabel: undefined },
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)', alignItems: 'flex-start' }}>
      <Toast {...args} tone="success" heading="Approved">
        The change is saved to your org and every connected machine picks it up on the next sync.
      </Toast>
      <Toast {...args} tone="error" dismissLabel="Dismiss" heading="Sync failed">
        There is no connection to the server. Check your network and try again in a moment.
      </Toast>
    </div>
  ),
};

let counter = 0;
const samples: Record<ToastTone, Omit<ToastData, 'id'>> = {
  plain: { tone: 'plain', text: 'Saved' },
  success: { tone: 'success', text: 'Approved', actionLabel: 'Undo', duration: 6000 },
  error: { tone: 'error', text: 'Sync failed: no connection', actionLabel: 'Try again' },
  notice: { tone: 'notice', text: 'Acme: Nora handed over', duration: 6000 },
};

export const StackPlayground: Story = {
  name: 'Stack (fixed, bottom right)',
  parameters: { docs: { story: { inline: false, iframeHeight: 360 } } },
  render: function Render() {
    const [toasts, setToasts] = useState<ToastData[]>([]);
    const add = (tone: ToastTone) => {
      counter += 1;
      setToasts((list) => [...list, { ...samples[tone], id: `t${counter}` }]);
    };
    return (
      <div style={{ display: 'flex', gap: 'var(--space-8)', flexWrap: 'wrap' }}>
        {(['plain', 'success', 'error', 'notice'] as const).map((tone) => (
          <Button key={tone} onClick={() => add(tone)}>
            Add {tone}
          </Button>
        ))}
        <ToastStack toasts={toasts} onDismiss={(id) => setToasts((list) => list.filter((toast) => toast.id !== id))} label="Notifications" dismissLabel="Dismiss" />
      </div>
    );
  },
};

export const OverALayer: Story = {
  name: 'Toast over a dialog or a lightbox',
  parameters: { docs: { story: { inline: false, iframeHeight: 420 } } },
  render: function Render() {
    const [layer, setLayer] = useState<'dialog' | 'lightbox' | null>(null);
    const [toasts, setToasts] = useState<ToastData[]>([]);
    const save = () => {
      counter += 1;
      setToasts((list) => [...list, { id: `t${counter}`, tone: 'success', text: 'Saved a copy', actionLabel: 'Undo' }]);
    };
    const close = () => setLayer(null);
    return (
      <div style={{ display: 'flex', gap: 'var(--space-8)', flexWrap: 'wrap' }}>
        <Button onClick={() => setLayer('dialog')}>Open the dialog</Button>
        <Button onClick={() => setLayer('lightbox')}>Open the picture</Button>
        <Dialog open={layer === 'dialog'} onClose={close} title="Export" closeLabel="Close" actions={<Button onClick={save}>Save a copy</Button>}>
          The toast stays usable over this dialog.
        </Dialog>
        <Lightbox
          open={layer === 'lightbox'}
          onClose={close}
          images={[{ src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='500'%3E%3Crect width='800' height='500' fill='gray'/%3E%3C/svg%3E", alt: 'chart.png' }]}
          index={0}
          onIndexChange={() => undefined}
          getLabel={(n, count) => `Picture ${n} of ${count}`}
          previousLabel="Previous"
          nextLabel="Next"
          closeLabel="Close"
          actions={[{ id: 'save', label: 'Save a copy', icon: 'external-link', onClick: save }]}
        />
        <ToastStack toasts={toasts} onDismiss={(id) => setToasts((list) => list.filter((toast) => toast.id !== id))} label="Notifications" dismissLabel="Dismiss" />
      </div>
    );
  },
};

const states = ['default', 'control hover', 'control focus-visible'] as const;
type State = (typeof states)[number];
const forced: Record<State, ForcedState | undefined> = { default: undefined, 'control hover': 'hover', 'control focus-visible': 'focus' };

const rows: Array<{ label: string; tone: ToastTone; text: string; actionLabel?: string }> = [
  { label: 'plain, dismiss', tone: 'plain', text: 'Saved' },
  { label: 'success, Undo', tone: 'success', text: 'Approved', actionLabel: 'Undo' },
  { label: 'error, Try again', tone: 'error', text: 'Sync failed: no connection', actionLabel: 'Try again' },
  { label: 'error, dismiss', tone: 'error', text: 'Could not send the file' },
  { label: 'notice, dismiss', tone: 'notice', text: 'Acme: Nora handed over' },
];

function cell(row: (typeof rows)[number], state: State) {
  const toast = (
    <Toast tone={row.tone} actionLabel={row.actionLabel} dismissLabel={row.actionLabel && row.tone !== 'error' ? undefined : 'Dismiss'}>
      {row.text}
    </Toast>
  );
  const target = row.actionLabel ? '.ds-button' : '.ds-icon-button';
  const force = forced[state];
  return force ? <ForceState state={force} target={target}>{toast}</ForceState> : toast;
}

function Grid() {
  return <StateGrid states={states} rows={rows.map((row) => ({ label: row.label, render: (s: State) => cell(row, s) }))} />;
}

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

function StackSpecimen() {
  const toasts: ToastData[] = [
    { id: 'a', tone: 'notice', text: 'Acme: Nora handed over' },
    { id: 'b', tone: 'success', text: 'Approved', actionLabel: 'Undo' },
    { id: 'c', tone: 'error', text: 'Sync failed: no connection', actionLabel: 'Try again' },
    { id: 'd', tone: 'plain', text: 'Saved' },
  ];
  return <ToastStack inline toasts={toasts} onDismiss={() => undefined} label="Notifications" dismissLabel="Dismiss" />;
}

export const StackStory: Story = {
  name: 'Stack: four sent, the newest three show',
  render: () => <StackSpecimen />,
};

export const IconAction: Story = {
  name: 'Link action as an icon button with a tooltip',
  render: (args) => (
    <Toast {...args} tone="notice" actionLabel="Open the chat" actionIcon="external-link" onAction={() => {}} dismissLabel="Dismiss">
      Acme: Nora replied
    </Toast>
  ),
};

export const Openable: Story = {
  name: 'Whole toast opens (go to chat)',
  render: (args) => (
    <Toast {...args} tone="notice" actionLabel={undefined} dismissLabel="Dismiss" onOpen={() => {}} openLabel="Open the chat">
      Acme: Nora replied
    </Toast>
  ),
};

import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Dialog } from '../Dialog/Dialog';
import { FocusView } from '../FocusView/FocusView';
import { sampleItems, sampleLabels } from '../FocusView/sample';
import { Lightbox } from '../Lightbox/Lightbox';
import { getFocusable } from '../_internal/focus-trap';
import { ToastStack } from './Toast';
import type { ToastData } from './Toast';

const images = [
  { src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: 'plan.png' },
  { src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: 'chart.png' },
];
const lightboxProps = {
  images,
  index: 0,
  onIndexChange: () => undefined,
  getLabel: (n: number, count: number) => `Picture ${n} of ${count}`,
  previousLabel: 'Previous',
  nextLabel: 'Next',
  closeLabel: 'Close',
};

type Close = () => void;
const layers: Array<[string, (open: boolean, onClose: Close, extra?: ReactNode) => ReactNode]> = [
  ['Lightbox', (open, onClose) => <Lightbox open={open} onClose={onClose} {...lightboxProps} />],
  ['Lightbox with actions', (open, onClose) => <Lightbox open={open} onClose={onClose} {...lightboxProps} actions={[{ id: 'save', label: 'Save a copy', icon: 'external-link', onClick: () => undefined }]} />],
  ['Dialog', (open, onClose, extra) => <Dialog open={open} onClose={onClose} title="Export" closeLabel="Close">Body{extra}</Dialog>],
  ['FocusView', (open, onClose) => <FocusView open={open} onClose={onClose} items={sampleItems} labels={sampleLabels} index={0} onIndexChange={() => undefined} undoWindowMs={4000} />],
];

const toast = (id: string, extra?: Partial<ToastData>): ToastData => ({ id, text: `Saved ${id}`, actionLabel: `Show ${id}`, ...extra });
const stackProps = { label: 'Notifications', dismissLabel: 'Dismiss' };

interface HostProps {
  layer: (typeof layers)[number][1];
  toasts?: ToastData[];
  onAction?: () => void;
  onClose?: () => void;
  inside?: boolean;
}

function Host({ layer, toasts: start = [toast('a')], onAction, onClose, inside = false }: HostProps) {
  const [open, setOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const stack = (
    <ToastStack
      {...stackProps}
      toasts={toasts.map((item) => ({ ...item, onAction: onAction ?? item.onAction }))}
      onDismiss={(id) => setToasts((list) => list.filter((item) => item.id !== id))}
    />
  );
  const close = () => {
    onClose?.();
    setOpen(false);
  };
  return (
    <div data-testid="app">
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <button type="button" onClick={() => setToasts(start)}>
        Send
      </button>
      <button type="button" data-testid="elsewhere">
        Elsewhere
      </button>
      {layer(open, close, <>{inside ? stack : null}<button type="button" onClick={() => setToasts(start)}>Save</button></>)}
      {inside ? null : stack}
    </div>
  );
}

const region = () => screen.getByRole('region', { name: 'Notifications' });
const layerElement = () => screen.getByRole('dialog');
const action = (id = 'a') => screen.getByRole('button', { name: `Show ${id}` });
/** Opens the layer, then sends the toasts as a late answer of the app would (the button behind is inert). */
async function openWithToasts(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Open' }));
  fireEvent.click(screen.getByText('Send'));
}
async function tabTo(user: ReturnType<typeof userEvent.setup>, element: HTMLElement, shift = false) {
  for (let i = 0; i < 20 && document.activeElement !== element; i += 1) await user.tab({ shift });
  expect(element).toHaveFocus();
}

describe.each(layers)('ToastStack over %s', (_name, layer) => {
  it('is a child of body that the layer leaves usable, and restores the rest', async () => {
    const user = userEvent.setup();
    const { container } = render(<Host layer={layer} />);
    await openWithToasts(user);
    expect(region().parentElement).toBe(document.body);
    expect(region()).not.toHaveAttribute('inert');
    expect(action().closest('[inert]')).toBeNull();
    expect(screen.getByText('Saved a').closest('[role="status"]')).toBe(action().closest('.ds-toast'));
    expect(container).toHaveAttribute('inert');
    await user.keyboard('{Escape}');
    await act(async () => undefined);
    expect(container).not.toHaveAttribute('inert');
  });

  it('takes a press without closing, then Escape still closes', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    const onClose = vi.fn();
    render(<Host layer={layer} onAction={onAction} onClose={onClose} />);
    await openWithToasts(user);
    const before = document.activeElement;
    await user.click(action());
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(before).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('puts the toast buttons after the layer items in the Tab order, both ways', async () => {
    const user = userEvent.setup();
    render(<Host layer={layer} toasts={[toast('a'), toast('b')]} />);
    await openWithToasts(user);
    expect(action().closest('.ds-toast')).not.toContainElement(document.activeElement as HTMLElement);
    const items = getFocusable(layerElement());
    const first = items[0]!;
    const last = items[items.length - 1]!;
    act(() => last.focus());
    await user.tab();
    expect(action('a')).toHaveFocus();
    await user.tab();
    expect(action('b')).toHaveFocus();
    await user.tab();
    expect(first).toHaveFocus();
    await user.tab({ shift: true });
    expect(action('b')).toHaveFocus();
    await user.tab({ shift: true });
    await user.tab({ shift: true });
    expect(last).toHaveFocus();
  });

  it('gives focus back where it was when the focused toast goes, and Tab stays trapped', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Host layer={layer} onClose={onClose} />);
    await openWithToasts(user);
    const last = getFocusable(layerElement()).pop()!;
    act(() => last.focus());
    await user.tab();
    await user.keyboard('{Enter}');
    expect(last).toHaveFocus();
    await user.tab();
    expect(layerElement()).toContainElement(document.activeElement as HTMLElement);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('moves focus back into the layer on Escape from a toast button, without closing', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Host layer={layer} onClose={onClose} />);
    await openWithToasts(user);
    const before = getFocusable(layerElement()).pop()!;
    act(() => before.focus());
    await user.tab();
    expect(action()).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(before).toHaveFocus();
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

const dialog = layers[2]![1];

describe('ToastStack over a layer: the edges', () => {
  it('renders in place in static markup, and in place when inline', () => {
    expect(renderToStaticMarkup(<div id="app"><ToastStack {...stackProps} toasts={[toast('a')]} onDismiss={() => undefined} /></div>)).toMatch(/^<div id="app"><div role="region"/);
    const { container } = render(<ToastStack {...stackProps} inline toasts={[toast('a')]} onDismiss={() => undefined} />);
    expect(container).toContainElement(region());
    expect(region()).not.toHaveAttribute('data-ds-above-layers');
  });

  it('leaves focus where the app moved it in the same action', async () => {
    const user = userEvent.setup();
    render(<Host layer={dialog} onAction={() => screen.getByRole('button', { name: 'Save' }).focus()} />);
    await openWithToasts(user);
    await tabTo(user, action());
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
  });

  it('goes into the layer when the place focus came from is gone or behind it', async () => {
    const user = userEvent.setup();
    render(<Host layer={dialog} />);
    await openWithToasts(user);
    await tabTo(user, action());
    act(() => {
      action().blur();
      screen.getByTestId('elsewhere').focus();
    });
    act(() => action().focus());
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('with no layer, gives focus back where it was', async () => {
    const user = userEvent.setup();
    render(<Host layer={dialog} />);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    act(() => screen.getByTestId('elsewhere').focus());
    act(() => action().focus());
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('elsewhere')).toHaveFocus();
  });

  it('gives focus back when the app takes the whole stack away', async () => {
    const stack = (shown: boolean) => (
      <div>
        <button type="button">Elsewhere</button>
        {shown ? <ToastStack {...stackProps} toasts={[toast('a')]} onDismiss={() => undefined} /> : null}
      </div>
    );
    const { rerender } = render(stack(true));
    act(() => screen.getByRole('button', { name: 'Elsewhere' }).focus());
    act(() => action().focus());
    rerender(stack(false));
    await act(async () => undefined);
    expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
  });

  it('still gives focus back when the browser blurs the button of the toast as it removes it', async () => {
    const stack = (toasts: ToastData[]) => (
      <div>
        <button type="button">Elsewhere</button>
        <ToastStack {...stackProps} toasts={toasts} onDismiss={() => undefined} />
      </div>
    );
    const { rerender } = render(stack([toast('a')]));
    act(() => screen.getByRole('button', { name: 'Elsewhere' }).focus());
    act(() => action().focus());
    // jsdom fires nothing on removal; Chromium blurs first, with the element still connected.
    act(() => {
      action().blur();
      rerender(stack([]));
    });
    await act(async () => undefined);
    expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
  });

  it('keeps the layer focus on a press on the toast text, and does not close it', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Host layer={dialog} onClose={onClose} />);
    await openWithToasts(user);
    const before = document.activeElement;
    await user.click(screen.getByText('Saved a'));
    expect(before).toHaveFocus();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('works when the app renders the stack inside the dialog: a press does not reach the scrim, Escape on it does not close', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Host layer={dialog} inside onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(region().parentElement).toBe(document.body);
    await tabTo(user, action());
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
    await user.click(action());
    expect(onClose).not.toHaveBeenCalled();
  });

  it('answers to the topmost of two layers, and stays usable when it closes', async () => {
    function Two() {
      const [top, setTop] = useState(false);
      return (
        <>
          <button type="button" data-testid="second" onClick={() => setTop(true)}>
            Second
          </button>
          <Lightbox open onClose={() => undefined} {...lightboxProps} />
          <Dialog open={top} onClose={() => setTop(false)} title="Export" closeLabel="Close dialog">
            Body
          </Dialog>
          <ToastStack {...stackProps} toasts={[toast('a')]} onDismiss={() => undefined} />
        </>
      );
    }
    const user = userEvent.setup();
    render(<Two />);
    fireEvent.click(screen.getByTestId('second'));
    act(() => action().focus());
    await user.tab();
    expect(screen.getByRole('button', { name: 'Close dialog' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(action()).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Close dialog' })).toHaveFocus();
    await user.keyboard('{Escape}');
    await act(async () => undefined);
    expect(action().closest('[inert]')).toBeNull();
    act(() => action().focus());
    await user.tab();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('with no toast button, Tab goes round the layer as before', async () => {
    const user = userEvent.setup();
    render(<Host layer={dialog} toasts={[{ id: 'a', text: 'Saved' }]} />);
    await openWithToasts(user);
    const items = getFocusable(layerElement());
    act(() => items[items.length - 1]!.focus());
    await user.tab();
    expect(items[0]).toHaveFocus();
    await user.tab({ shift: true });
    expect(items[items.length - 1]).toHaveFocus();
  });
});

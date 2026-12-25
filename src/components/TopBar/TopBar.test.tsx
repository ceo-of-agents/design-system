import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { UsageChip } from '../UsageChip/UsageChip';
import type { UsageWindow } from '../UsageChip/UsageChip';
import { TopBar } from './TopBar';
import type { AppUpdate, TopBarProps } from './TopBar';

const props = (over: Partial<TopBarProps> = {}): TopBarProps => ({
  orgName: 'Harbor Studio with a very long name',
  orgChart: { label: 'Open org chart', icon: <span />, pressed: false },
  sidePanel: { label: 'Show side panel', icon: <span />, expanded: false, waiting: 3, waitingLabel: '3 waiting on you' },
  ...over,
});

describe('TopBar', () => {
  it('is a header with the org name as a heading and the full name in title', () => {
    render(<TopBar {...props()} />);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    const heading = screen.getByRole('heading', { level: 2, name: 'Harbor Studio with a very long name' });
    expect(heading).toHaveAttribute('title', 'Harbor Studio with a very long name');
  });

  it('shows the step in place of the label when asked, and keeps both otherwise', () => {
    const plugin = { text: 'Plugin v1', state: 'updating' as const, step: 'Updating the add-on…' };
    const { rerender } = render(<TopBar {...props({ plugin })} />);
    expect(screen.getByText('Plugin v1')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Updating the add-on…');
    rerender(<TopBar {...props({ plugin: { ...plugin, stepReplacesText: true } })} />);
    expect(screen.queryByText('Plugin v1')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('Updating the add-on…');
  });

  it('takes a formatted org name with a plain title', () => {
    render(<TopBar {...props({ orgName: <>Harbor <em>Studio</em></>, orgTitle: 'Harbor Studio' })} />);
    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading).toHaveAttribute('title', 'Harbor Studio');
    expect(heading.querySelector('em')).not.toBeNull();
  });

  it('adds the window inset class only when asked', () => {
    const { rerender } = render(<TopBar {...props()} />);
    expect(screen.getByRole('banner')).not.toHaveClass('has-window-inset');
    rerender(<TopBar {...props({ windowButtonsInset: true })} />);
    expect(screen.getByRole('banner')).toHaveClass('has-window-inset');
  });

  it('wires the toggles', async () => {
    const onChart = vi.fn();
    render(<TopBar {...props({ orgChart: { label: 'Open org chart', icon: <span />, pressed: true, onClick: onChart } })} />);
    const chart = screen.getByRole('button', { name: 'Open org chart' });
    expect(chart).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(chart);
    expect(onChart).toHaveBeenCalledOnce();
    const side = screen.getByRole('button', { name: 'Show side panel' });
    expect(side).toHaveAttribute('aria-expanded', 'false');
    expect(side).toHaveAttribute('aria-controls', 'side-panel');
  });

  it('gives the side panel toggle a tooltip with its shortcut, only when there is one', () => {
    const { rerender } = render(<TopBar {...props()} />);
    const plain = () => screen.getByRole('button', { name: 'Show side panel' });
    expect(plain().parentElement).toHaveClass('ds-topbar__side');
    expect(screen.queryByRole('tooltip', { hidden: true })).toBeNull();
    rerender(<TopBar {...props({ sidePanel: { label: 'Show side panel', icon: <span />, expanded: false, shortcut: 'Cmd+Option+S' } })} />);
    const tip = screen.getByRole('tooltip', { hidden: true });
    expect(tip).toHaveTextContent('Show side panelCmd+Option+S');
    expect(tip.querySelector('.ds-shortcut-hint')).toHaveTextContent('Cmd+Option+S');
    expect(plain()).toHaveAttribute('aria-describedby', tip.id);
  });

  it('shows the waiting badge only while the side panel is hidden', () => {
    const { rerender } = render(<TopBar {...props()} />);
    expect(screen.getByRole('img', { name: '3 waiting on you' })).toBeInTheDocument();
    rerender(<TopBar {...props({ sidePanel: { label: 'Hide side panel', icon: <span />, expanded: true, waiting: 3, waitingLabel: '3 waiting on you' } })} />);
    expect(screen.queryByRole('img', { name: '3 waiting on you' })).toBeNull();
  });

  it('draws the plugin label with an Update button and its running step', () => {
    render(
      <TopBar
        {...props({
          plugin: { text: 'ceo-of-agents, update available', state: 'updating', step: 'Checking versions…', action: { label: 'Update', loadingLabel: 'Updating…' } },
        })}
      />,
    );
    expect(screen.getByRole('button', { name: 'Updating…' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Checking versions…');
  });

  it('draws a plugin error as an alert with details and a Retry button', () => {
    render(<TopBar {...props({ plugin: { text: 'Could not update', state: 'error', details: { label: 'Details', text: 'exit 1' }, action: { label: 'Retry' } } })} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not update');
    expect(screen.getByText('Details')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('draws the app update only when given, with a tooltip on the ready state', () => {
    const { rerender } = render(<TopBar {...props()} />);
    expect(screen.queryByRole('button', { name: 'Update app' })).toBeNull();
    rerender(<TopBar {...props({ appUpdate: { state: 'available', label: 'Update app' } })} />);
    expect(screen.getByRole('button', { name: 'Update app' })).toBeInTheDocument();
    rerender(<TopBar {...props({ appUpdate: { state: 'error', label: 'Try again', text: 'Download failed' } })} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Download failed');
  });
});

describe('TopBar update slot', () => {
  const reason = 'The download stopped: no connection';
  const failed: AppUpdate = { state: 'error', label: 'Try again', text: 'Update failed', tooltip: reason };
  const withPopover: AppUpdate = {
    ...failed,
    popover: { title: 'Update the tool', children: <p>Run the example update.</p>, actions: <button type="button">Check again</button> },
  };
  const tip = () => screen.getByText(reason).closest('[role="tooltip"]');
  const button = (name: string) => screen.getByRole('button', { name });
  // Focus is handed over in a microtask after the slot is removed.
  const settle = () => act(async () => {});

  it('shows and describes the failure reason on hover', async () => {
    render(<TopBar {...props({ appUpdate: failed })} />);
    expect(tip()).not.toBeVisible();
    await userEvent.hover(button('Try again'));
    await waitFor(() => expect(tip()).toBeVisible());
    expect(button('Try again')).toHaveAccessibleDescription(reason);
  });

  it('shows the failure reason on keyboard focus', async () => {
    render(<TopBar {...props({ appUpdate: failed })} />);
    await userEvent.tab();
    expect(button('Try again')).toHaveFocus();
    await waitFor(() => expect(tip()).toBeVisible());
    expect(button('Try again')).toHaveAttribute('aria-describedby', tip()!.id);
  });

  it('shows and describes no tooltip without text', async () => {
    render(<TopBar {...props({ appUpdate: { state: 'available', label: 'Update' } })} />);
    await userEvent.hover(button('Update'));
    await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(button('Update')).not.toHaveAttribute('aria-describedby');
  });

  it('keeps the same button and its focus from available to downloading to error', () => {
    const { rerender } = render(<TopBar {...props({ appUpdate: { state: 'available', label: 'Update' } })} />);
    const node = button('Update');
    node.focus();
    rerender(<TopBar {...props({ appUpdate: { state: 'downloading', label: 'Updating', text: 'Downloading…', tooltip: 'Example update' } })} />);
    expect(button('Updating')).toBe(node);
    expect(node).toHaveFocus();
    rerender(<TopBar {...props({ appUpdate: withPopover })} />);
    expect(button('Try again')).toBe(node);
    expect(node).toHaveFocus();
    rerender(<TopBar {...props({ appUpdate: { state: 'ready', label: 'Restart to update' } })} />);
    expect(button('Restart to update')).toBe(node);
    expect(node).toHaveFocus();
    expect(node).not.toHaveAttribute('aria-haspopup');
  });

  it('stays focusable but ignores clicks while downloading', async () => {
    const onClick = vi.fn();
    render(<TopBar {...props({ appUpdate: { ...withPopover, state: 'downloading', label: 'Updating', text: 'Downloading…', onClick } })} />);
    const node = button('Updating');
    expect(node).not.toBeDisabled();
    expect(node).toHaveAttribute('aria-disabled', 'true');
    expect(node).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(node);
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('Downloading…');
  });

  it('opens its popover, keeps the tooltip closed and returns focus on Escape', async () => {
    const onClick = vi.fn();
    const onOpenChange = vi.fn();
    render(<TopBar {...props({ appUpdate: { ...withPopover, onClick, popover: { ...withPopover.popover!, onOpenChange } } })} />);
    const node = button('Try again');
    expect(node).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(node);
    expect(onClick).toHaveBeenCalledOnce();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole('dialog', { name: 'Update the tool' })).toContainElement(document.activeElement as HTMLElement);
    expect(node).toHaveAttribute('aria-expanded', 'true');
    await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
    expect(tip()).not.toBeVisible();
    await userEvent.keyboard('{Escape}');
    expect(node).toHaveFocus();
    expect(node).toHaveAttribute('aria-expanded', 'false');
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('takes the popover name and controlled open state', () => {
    const popover = { ...withPopover.popover!, label: 'Tool update' };
    const { rerender } = render(<TopBar {...props({ appUpdate: { ...failed, popover: { ...popover, open: false } } })} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(<TopBar {...props({ appUpdate: { ...failed, popover: { ...popover, open: true } } })} />);
    expect(screen.getByRole('dialog', { name: 'Tool update' })).toBeInTheDocument();
  });

  it('moves focus to the button when only the popover goes away', async () => {
    const { rerender } = render(<TopBar {...props({ appUpdate: withPopover })} />);
    const node = button('Try again');
    await userEvent.click(node);
    rerender(<TopBar {...props({ appUpdate: failed })} />);
    expect(node).toHaveFocus();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    rerender(<TopBar {...props({ appUpdate: withPopover })} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('moves focus to the next control when the slot goes away with its button focused', async () => {
    const { rerender } = render(<TopBar {...props({ appUpdate: failed })} />);
    button('Try again').focus();
    rerender(<TopBar {...props()} />);
    await settle();
    expect(button('Open org chart')).toHaveFocus();
  });

  it('moves focus to the next control when the slot goes away with focus in its popover', async () => {
    const { rerender } = render(<TopBar {...props({ appUpdate: withPopover })} />, { reactStrictMode: true });
    await userEvent.click(button('Try again'));
    expect(button('Check again')).toHaveFocus();
    rerender(<TopBar {...props()} />);
    await settle();
    expect(button('Open org chart')).toHaveFocus();
  });

  it('moves focus to the previous control when none follows', async () => {
    const only = { orgChart: undefined, sidePanel: undefined, plugin: { text: 'Tool v1', action: { label: 'Refresh' } } };
    const { rerender } = render(<TopBar {...props({ ...only, appUpdate: failed })} />);
    button('Try again').focus();
    rerender(<TopBar {...props(only)} />);
    await settle();
    expect(button('Refresh')).toHaveFocus();
  });

  it('leaves focus alone when the slot goes away with focus elsewhere', async () => {
    const { rerender } = render(<TopBar {...props({ appUpdate: failed })} />);
    button('Show side panel').focus();
    rerender(<TopBar {...props()} />);
    await settle();
    expect(button('Show side panel')).toHaveFocus();
  });
});

describe('TopBar scheduled toggle', () => {
  it('sits right before the org chart toggle, and leaves the bar unchanged when absent', async () => {
    const onClick = vi.fn();
    const orgChart = { label: 'Open org chart', icon: null, pressed: false };
    const { rerender } = render(<TopBar orgName="Harbor" orgChart={orgChart} />);
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Open org chart']);
    rerender(<TopBar orgName="Harbor" orgChart={orgChart} scheduled={{ label: 'Scheduled', icon: null, pressed: true, onClick }} />);
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Scheduled', 'Open org chart']);
    const toggle = screen.getByRole('button', { name: 'Scheduled' });
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(toggle);
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('TopBar long error text', () => {
  const text = 'The add-on is not set up for this computer yet. The app keeps working.';
  const plugin = { text, state: 'error' as const, details: { label: 'Details', text: 'exit 1' }, action: { label: 'Retry' } };
  // jsdom has no layout: the message is cut when its content is wider than its box.
  const widths = (scroll: number, client: number) => {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(scroll);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(client);
  };
  const panel = () => document.querySelector('.ds-topbar__panel')!;
  afterEach(() => vi.restoreAllMocks());

  it('keeps the whole text in the alert, in its own element after the icon', () => {
    widths(400, 0);
    render(<TopBar {...props({ plugin })} />);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe(text);
    expect(alert.lastElementChild).toHaveClass('ds-topbar__message');
    expect(alert.lastElementChild).not.toHaveAttribute('aria-hidden');
  });

  it('shows the text in the Details panel, before the details, only while it is cut', () => {
    widths(400, 90);
    const { rerender } = render(<TopBar {...props({ plugin })} />);
    expect(panel().firstElementChild).toHaveTextContent(text);
    expect(panel().querySelector('pre')!.textContent).toBe('exit 1');
    expect(screen.getByRole('alert')).not.toHaveAttribute('title');
    widths(90, 90);
    rerender(<TopBar {...props({ plugin: { ...plugin, state: 'idle' } })} />);
    expect(panel().textContent).toBe('exit 1');
  });

  it('adds nothing when the text fits', () => {
    widths(90, 90);
    render(<TopBar {...props({ plugin, appUpdate: { state: 'error', label: 'Try again', text: 'Update failed' } })} />);
    expect(panel().textContent).toBe('exit 1');
    expect(panel().children).toHaveLength(1);
    screen.getAllByRole('alert').forEach((alert) => expect(alert).not.toHaveAttribute('title'));
  });

  it('gives a cut text without details a native title, in both slots', () => {
    widths(400, 90);
    render(
      <TopBar {...props({ plugin: { text, state: 'error' }, appUpdate: { state: 'error', label: 'Try again', text: 'Update failed' } })} />,
    );
    const [first, second] = screen.getAllByRole('alert');
    expect(first).toHaveAttribute('title', text);
    expect(second).toHaveAttribute('title', 'Update failed');
  });

  it('draws a text without an error with no alert and no error layout', () => {
    widths(400, 90);
    const { rerender } = render(<TopBar {...props({ plugin: { text, state: 'updated' } })} />);
    const bare = () => {
      expect(screen.queryByRole('alert')).toBeNull();
      expect(document.querySelector('.ds-topbar__right')).not.toHaveClass('has-error');
      expect(screen.getByText(text)).toHaveClass('ds-topbar__message');
    };
    bare();
    rerender(<TopBar {...props({ plugin: { text } })} />);
    bare();
    rerender(<TopBar {...props({ appUpdate: { state: 'downloading', label: 'Update', text } })} />);
    bare();
  });
});


describe('TopBar long status text', () => {
  const widths = (scroll: number, client: number) => {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(scroll);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(client);
  };
  const label = 'Tool v1.2.0, up to date';
  const step = 'Updating the add-on…';
  const download = 'Downloading the example update…';
  const busy: Partial<TopBarProps> = {
    plugin: { text: label, state: 'updating', step },
    appUpdate: { state: 'downloading', label: 'Update', text: download },
  };
  const holder = (value: string) => screen.getByText(value).closest('.ds-topbar__plugin-text')!;
  afterEach(() => vi.restoreAllMocks());

  it('gives every cut text a native title and keeps it whole, live regions included', () => {
    widths(400, 0);
    render(<TopBar {...props(busy)} />);
    for (const value of [label, step, download]) {
      expect(holder(value)).toHaveAttribute('title', value);
      expect(screen.getByText(value).textContent).toBe(value);
      expect(screen.getByText(value)).not.toHaveAttribute('aria-hidden');
    }
    const regions = screen.getAllByRole('status');
    expect(regions.map((region) => region.textContent)).toEqual([step, download]);
    regions.forEach((region) => expect(region).toHaveAttribute('aria-live', 'polite'));
  });

  it('adds no title when the texts fit', () => {
    widths(90, 90);
    render(<TopBar {...props(busy)} />);
    for (const value of [label, step, download]) expect(holder(value)).not.toHaveAttribute('title');
  });

  it('keeps the check outside the part that is cut', () => {
    render(<TopBar {...props({ plugin: { text: label, state: 'updated' } })} />);
    expect(holder(label).firstElementChild).toHaveClass('ds-icon');
    expect(holder(label).lastElementChild).toBe(screen.getByText(label));
  });

  it('shows a cut text in the Details panel instead of a title', () => {
    widths(400, 90);
    render(<TopBar {...props({ plugin: { text: label, details: { label: 'Details', text: 'exit 1' } } })} />);
    expect(document.querySelector('.ds-topbar__panel-message')).toHaveTextContent(label);
    expect(document.querySelector('.ds-topbar__plugin-text')).not.toHaveAttribute('title');
  });

  it('gives an error its own element, so the alert is inserted and announced', () => {
    const { rerender } = render(<TopBar {...props({ plugin: { text: label } })} />);
    const before = holder(label);
    rerender(<TopBar {...props({ plugin: { text: label, state: 'error' } })} />);
    expect(screen.getByRole('alert')).not.toBe(before);
  });
});

describe('TopBar short usage texts', () => {
  const window = (id: string) => ({ id, text: `${id} 62%, 2 h`, shortText: `${id} 62%` });
  const three = [window('Session'), window('Week'), window('Opus')];
  const chips = (windows: UsageWindow[] = three) => <UsageChip unknownText="Usage unknown" label="Plan usage" windows={windows} />;
  const short = () => screen.getByRole('banner').hasAttribute('data-short-usage');
  // jsdom has no layout: the bar is `bar` wide, and the name is cut while the full chips are in (and also with the short ones if asked).
  let layout = { bar: 800, cut: true, cutWhenShort: false };
  beforeEach(() => {
    layout = { bar: 800, cut: true, cutWhenShort: false };
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.tagName === 'HEADER' ? layout.bar : 90;
    });
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
      const header = this.closest('header');
      const cut = layout.cut && (layout.cutWhenShort || !header?.hasAttribute('data-short-usage'));
      return this.tagName === 'H2' && cut ? 93 : 90;
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('shortens with no error and with one, only when there is no room', () => {
    const { rerender } = render(<TopBar {...props({ usage: chips() })} />);
    expect(short()).toBe(true);
    rerender(<TopBar {...props({ usage: chips(), plugin: { text: 'Could not update', state: 'error' } })} />);
    expect(short()).toBe(true);
    layout.cut = false;
    rerender(<TopBar {...props({ usage: chips(), plugin: { text: 'Could not update', state: 'error' } })} />);
    expect(short()).toBe(false);
  });

  it('always measures the full texts, so the short layout having room does not bring them back', () => {
    const { rerender } = render(<TopBar {...props({ usage: chips() })} />);
    rerender(<TopBar {...props({ usage: chips() })} />);
    expect(short()).toBe(true);
    layout.cutWhenShort = true;
    rerender(<TopBar {...props({ usage: chips() })} />);
    expect(short()).toBe(true);
  });

  it('keeps the full texts in a wide bar, with two chips and without a shortText', () => {
    layout = { bar: 1284, cut: true, cutWhenShort: true };
    const { rerender } = render(<TopBar {...props({ usage: chips() })} />);
    expect(short()).toBe(false);
    layout.bar = 800;
    rerender(<TopBar {...props({ usage: chips(three.slice(0, 2)) })} />);
    expect(short()).toBe(false);
    rerender(<TopBar {...props({ usage: chips(three.map(({ id, text }) => ({ id, text }))) })} />);
    expect(short()).toBe(false);
  });

  it('measures again when the usage node renders on its own', async () => {
    let add = () => {};
    function Own() {
      const [windows, setWindows] = useState(three.slice(0, 2));
      add = () => setWindows(three);
      return chips(windows);
    }
    render(<TopBar {...props({ usage: <Own /> })} />);
    expect(short()).toBe(false);
    act(() => add());
    await waitFor(() => expect(short()).toBe(true));
  });

  it('measures again when the bar is resized and once the fonts are ready', async () => {
    const resized: Array<[Element, () => void]> = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private callback: () => void) {}
        observe(node: Element) {
          resized.push([node, this.callback]);
        }
        disconnect() {}
      },
    );
    let ready = () => {};
    Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: new Promise<void>((resolve) => (ready = resolve)) } });
    layout.cut = false;
    render(<TopBar {...props({ usage: chips() })} />);
    expect(short()).toBe(false);
    layout.cut = true;
    act(() => resized.filter(([node]) => node.tagName === 'HEADER').forEach(([, callback]) => callback()));
    expect(short()).toBe(true);
    layout.cut = false;
    await act(async () => ready());
    expect(short()).toBe(false);
    Reflect.deleteProperty(document, 'fonts');
  });
});

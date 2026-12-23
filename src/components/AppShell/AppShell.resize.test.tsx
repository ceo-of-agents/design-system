import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { DispatchList } from '../DispatchIndicator/DispatchIndicator';
import type { DispatchItem } from '../DispatchIndicator/DispatchIndicator';
import { useCalmRemoval } from '../DepartmentRow/useCalmRemoval';
import { PanelSection } from '../PanelSection/PanelSection';
import { expectNoA11yViolations } from '../_internal/axe';
import { AppShell } from './AppShell';
import type { SideResize } from './AppShell';

let windowWidth = 1280;
let reducedMotion = false;
const observers = new Set<() => void>();

beforeEach(() => {
  windowWidth = 1280;
  reducedMotion = false;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      private targets = new Set<Element>();
      private fire: () => void;
      constructor(callback: (entries: unknown[]) => void) {
        this.fire = () => callback(Array.from(this.targets, (target) => ({ target, contentRect: { width: (target as HTMLElement).clientWidth } })));
      }
      observe(target: Element) {
        this.targets.add(target);
        observers.add(this.fire);
      }
      disconnect() {
        observers.delete(this.fire);
      }
    },
  );
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reducedMotion, media: query, addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('ds-app-shell__body') ? windowWidth - 72 : 0;
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  observers.clear();
});

const commit = vi.fn();
const change = vi.fn();
beforeEach(() => {
  commit.mockClear();
  change.mockClear();
});

type Extra = Partial<SideResize> & { initial?: number | null; sideOpen?: boolean; side?: React.ReactNode };

function Shell({ initial = null, sideOpen = true, side = <p>side</p>, ...resize }: Extra) {
  const [width, setWidth] = useState(initial);
  return (
    <AppShell
      rail={<nav aria-label="Orgs">rail</nav>}
      side={side}
      sideOpen={sideOpen}
      sideLabel="Side panel"
      sideResize={{
        width,
        label: 'Side panel width',
        valueText: (px) => `${px} pixels`,
        onChange: change,
        onCommit: (px) => {
          commit(px);
          setWidth(px);
        },
        ...resize,
      }}
    >
      <p>centre</p>
    </AppShell>
  );
}

const handle = () => screen.getByRole('separator', { name: 'Side panel width' });
const panel = () => document.getElementById('side-panel')!;
const width = () => panel().style.getPropertyValue('--ds-side-width');
const pointer = { pointerId: 1, button: 0, isPrimary: true };
const down = (x = 800) => fireEvent.pointerDown(handle(), { ...pointer, clientX: x });
const move = (x: number) => fireEvent.pointerMove(handle(), { ...pointer, clientX: x });
const up = () => fireEvent.pointerUp(handle(), pointer);
const key = (name: string, shiftKey = false) => fireEvent.keyDown(handle(), { key: name, shiftKey });
const resizeWindow = (to: number) =>
  act(() => {
    windowWidth = to;
    observers.forEach((fire) => fire());
  });

describe('AppShell without sideResize', () => {
  it('has no handle, no inline width and no container', () => {
    const { container } = render(
      <AppShell rail="rail" side={<p>side</p>} sideOpen>
        x
      </AppShell>,
    );
    expect(screen.queryByRole('separator')).toBeNull();
    expect(panel()).not.toHaveAttribute('style');
    expect(panel().className).toBe('ds-app-shell__side');
    expect(Array.from(container.querySelector('.ds-app-shell__body')!.children, (child) => child.tagName)).toEqual(['MAIN', 'ASIDE']);
    expect(container.querySelector('[class*="resize"]')).toBeNull();
  });
});

describe('AppShell with sideResize', () => {
  it('writes the panel width in the observer callback, before React renders again', () => {
    render(<Shell initial={480} />);
    expect(width()).toBe('480px');
    // Inside one act, state updates wait for its end: what is read here is what the callback itself wrote.
    const seen: string[] = [];
    act(() => {
      for (const to of [960, 1280]) {
        windowWidth = to;
        observers.forEach((fire) => fire());
        seen.push(`${width()} of ${handle().getAttribute('aria-valuenow')}`);
      }
    });
    expect(seen).toEqual(['360px of 480', '480px of 480']);
    expect(commit).not.toHaveBeenCalled();
  });

  it('draws a separator for the panel, between the centre and the panel', () => {
    render(<Shell />);
    const node = handle();
    expect(node).toHaveAttribute('aria-orientation', 'vertical');
    expect(node).toHaveAttribute('aria-controls', 'side-panel');
    expect(node).toHaveAttribute('aria-valuenow', '300');
    expect(node).toHaveAttribute('aria-valuemin', '256');
    expect(node).toHaveAttribute('aria-valuemax', '480');
    expect(node).toHaveAttribute('aria-valuetext', '300 pixels');
    expect(node).toHaveAttribute('tabindex', '0');
    expect(width()).toBe('300px');
    expect(panel().previousElementSibling).toContainElement(node);
  });

  it('has no axe violations', async () => {
    const { container } = render(<Shell hint="Drag to change the width." />);
    await expectNoA11yViolations(container);
  });

  it('follows the pointer while dragging and commits on release', () => {
    render(<Shell />);
    down();
    move(750);
    expect(width()).toBe('350px');
    expect(handle()).toHaveAttribute('aria-valuenow', '350');
    expect(document.querySelector('.ds-resize-shield')).not.toBeNull();
    expect(commit).not.toHaveBeenCalled();
    move(100);
    expect(width()).toBe('480px');
    expect(handle()).toHaveAttribute('data-limit', 'max');
    move(900);
    expect(width()).toBe('256px');
    expect(handle()).toHaveAttribute('data-limit', 'min');
    move(770);
    up();
    expect(commit.mock.calls).toEqual([[330]]);
    expect(change).toHaveBeenLastCalledWith(330);
    expect(width()).toBe('330px');
    expect(handle()).toHaveAttribute('aria-valuenow', '330');
    expect(document.querySelector('.ds-resize-shield')).toBeNull();
  });

  it('changes nothing for a press that moves under 3 px', () => {
    render(<Shell />);
    down();
    move(798);
    up();
    expect(width()).toBe('300px');
    expect(commit).not.toHaveBeenCalled();
    expect(change).not.toHaveBeenCalled();
  });

  it('ignores a secondary button', () => {
    render(<Shell />);
    fireEvent.pointerDown(handle(), { ...pointer, button: 2, clientX: 800 });
    move(700);
    expect(width()).toBe('300px');
  });

  it.each([
    ['Escape', () => fireEvent.keyDown(window, { key: 'Escape' })],
    ['a cancelled pointer', () => fireEvent.pointerCancel(handle(), pointer)],
    ['a lost capture', () => fireEvent.lostPointerCapture(handle(), pointer)],
  ])('goes back to the start width on %s and saves nothing', (_name, cancel) => {
    render(<Shell initial={320} />);
    down();
    move(700);
    act(() => void cancel());
    up();
    expect(width()).toBe('320px');
    expect(handle()).toHaveAttribute('aria-valuenow', '320');
    expect(commit).not.toHaveBeenCalled();
    expect(document.querySelector('.ds-resize-shield')).toBeNull();
  });

  it('goes to the default on double click, gliding for 200 ms', () => {
    vi.useFakeTimers();
    render(<Shell initial={420} />);
    fireEvent.doubleClick(handle());
    expect(commit.mock.calls).toEqual([[null]]);
    expect(width()).toBe('300px');
    expect(panel()).toHaveAttribute('data-glide');
    act(() => void vi.advanceTimersByTime(200));
    expect(panel()).not.toHaveAttribute('data-glide');
  });

  it('goes to the default at once with reduced motion', () => {
    reducedMotion = true;
    render(<Shell initial={420} />);
    fireEvent.doubleClick(handle());
    expect(width()).toBe('300px');
    expect(panel()).not.toHaveAttribute('data-glide');
  });

  it.each([
    ['ArrowLeft', false, 316],
    ['ArrowRight', false, 284],
    ['ArrowLeft', true, 348],
    ['ArrowRight', true, 256],
    ['Home', false, 256],
    ['End', false, 480],
  ])('steps with %s (shift %s) and commits 400 ms later', (name, shift, expected) => {
    vi.useFakeTimers();
    render(<Shell />);
    key(name, shift);
    expect(width()).toBe(`${expected}px`);
    expect(handle()).toHaveAttribute('aria-valuenow', String(expected));
    act(() => void vi.advanceTimersByTime(399));
    expect(commit).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(commit.mock.calls).toEqual([[expected]]);
    expect(width()).toBe(`${expected}px`);
  });

  it('commits once after the last of several keys', () => {
    vi.useFakeTimers();
    render(<Shell />);
    key('ArrowLeft');
    act(() => void vi.advanceTimersByTime(300));
    key('ArrowLeft');
    act(() => void vi.advanceTimersByTime(400));
    expect(commit.mock.calls).toEqual([[332]]);
  });

  it('resets with Enter, dropping keys not saved yet', () => {
    vi.useFakeTimers();
    render(<Shell initial={400} />);
    key('ArrowLeft');
    key('Enter');
    act(() => void vi.advanceTimersByTime(400));
    expect(commit.mock.calls).toEqual([[null]]);
    expect(width()).toBe('300px');
  });

  it('saves pending keys on blur, on unmount and before a drag', () => {
    vi.useFakeTimers();
    const blurred = render(<Shell />);
    key('ArrowLeft');
    fireEvent.blur(handle());
    expect(commit.mock.calls).toEqual([[316]]);
    key('ArrowLeft');
    down();
    expect(commit.mock.calls).toEqual([[316], [332]]);
    up();
    key('ArrowLeft');
    blurred.unmount();
    expect(commit.mock.calls).toEqual([[316], [332], [348]]);
  });

  it('keeps the saved width when a key has nowhere to go', () => {
    vi.useFakeTimers();
    windowWidth = 960;
    render(<Shell initial={400} />);
    key('ArrowLeft');
    key('End');
    act(() => void vi.advanceTimersByTime(400));
    expect(commit).not.toHaveBeenCalled();
  });

  it('gives way to a narrower window without saving, and returns', () => {
    render(<Shell initial={460} />);
    expect(width()).toBe('460px');
    resizeWindow(960);
    expect(width()).toBe('360px');
    expect(handle()).toHaveAttribute('aria-valuemax', '360');
    expect(handle()).toHaveAttribute('aria-valuenow', '360');
    resizeWindow(1280);
    expect(width()).toBe('460px');
    expect(commit).not.toHaveBeenCalled();
  });

  it('keeps the timeline width free when it is docked open', () => {
    windowWidth = 1440;
    render(
      <AppShell rail="rail" side={<p>side</p>} sideOpen timelineMode="docked" timelineOpen sideResize={{ width: 480, label: 'Side panel width', valueText: String, onCommit: commit }}>
        x
      </AppShell>,
    );
    expect(width()).toBe('368px');
  });

  it('has no handle while hidden, disabled or without a choice, and keeps the width', () => {
    const { rerender } = render(<Shell initial={400} />);
    rerender(<Shell initial={400} sideOpen={false} />);
    expect(screen.queryByRole('separator')).toBeNull();
    rerender(<Shell initial={400} disabled />);
    expect(screen.queryByRole('separator')).toBeNull();
    expect(width()).toBe('400px');
    rerender(<Shell initial={400} />);
    expect(handle()).toHaveAttribute('aria-valuenow', '400');
    resizeWindow(700);
    expect(screen.queryByRole('separator')).toBeNull();
  });

  it('drops a drag when the handle goes away', () => {
    const { rerender } = render(<Shell />);
    down();
    move(700);
    rerender(<Shell sideOpen={false} />);
    expect(commit).not.toHaveBeenCalled();
    expect(document.querySelector('.ds-resize-shield')).toBeNull();
    expect(width()).toBe('300px');
  });

  it('takes the compact gutter from the outer width of the centre', () => {
    const root = document.documentElement.style;
    root.setProperty('--size-breakpoint-centre-compact', '720px');
    root.setProperty('--space-gutter', '40px');
    let outer = 799;
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => outer);
    render(<Shell />);
    expect(screen.getByRole('main')).toHaveAttribute('data-compact');
    outer = 800;
    resizeWindow(1281);
    expect(screen.getByRole('main')).not.toHaveAttribute('data-compact');
    root.removeProperty('--size-breakpoint-centre-compact');
    root.removeProperty('--space-gutter');
  });
});

const task = (id: string): DispatchItem => ({ id, state: 'working', stateLabel: 'Working', description: `Task ${id}` });

function Tasks({ ids }: { ids: string[] }) {
  const calm = useCalmRemoval(ids, (id) => id);
  return (
    <div ref={calm.ref}>
      <DispatchList label="Tasks" items={calm.items.map(task)} />
    </div>
  );
}

describe('section titles while the width changes', () => {
  const section = (
    <PanelSection title="Waiting on you">
      <p>cards</p>
    </PanelSection>
  );
  const cut = (yes: boolean) => {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('ds-section-head__title') && yes ? 200 : 0;
    });
  };

  it('gives a cut title a tooltip with the whole of it', async () => {
    vi.useFakeTimers();
    cut(true);
    render(<Shell side={section} />);
    fireEvent.mouseEnter(screen.getByRole('button', { name: 'Waiting on you' }).parentElement!);
    act(() => vi.advanceTimersByTime(260));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Waiting on you');
  });

  it('shows none while the title fits, and keeps the same button when it starts to be cut', () => {
    cut(false);
    render(<Shell side={section} />);
    const button = screen.getByRole('button', { name: 'Waiting on you' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    cut(true);
    act(() => observers.forEach((fire) => fire()));
    expect(screen.getByRole('button', { name: 'Waiting on you' })).toBe(button);
  });

  it('wraps nothing without sideResize', () => {
    cut(true);
    render(<AppShell rail={null} side={section} sideOpen sideLabel="Side panel">centre</AppShell>);
    expect(screen.getByRole('button', { name: 'Waiting on you' }).parentElement).toHaveClass('ds-section-head');
    expect(screen.queryByRole('tooltip', { hidden: true })).toBeNull();
  });
});

describe('lists while the width changes', () => {
  it('holds ended lines until the release, and moves nothing', () => {
    vi.useFakeTimers();
    const { rerender } = render(<Shell side={<Tasks ids={['a', 'b', 'c']} />} />);
    down();
    move(700);
    rerender(<Shell side={<Tasks ids={['c', 'd']} />} />);
    act(() => void vi.advanceTimersByTime(5000));
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(document.querySelector('.ds-list-enter, .ds-list-leave')).toBeNull();
    up();
    // Released together, with the usual exit.
    expect(document.querySelectorAll('.ds-list-leave')).toHaveLength(2);
  });

  it('keeps the usual motion at other times', () => {
    const { rerender } = render(<Shell side={<DispatchList label="Tasks" items={[task('a')]} />} />);
    rerender(<Shell side={<DispatchList label="Tasks" items={[task('a'), task('b')]} />} />);
    expect(document.querySelector('.ds-list-enter')).not.toBeNull();
  });
});

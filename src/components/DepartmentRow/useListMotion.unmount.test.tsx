import { StrictMode } from 'react';
import { act, render } from '@testing-library/react';
import { moveRow } from './list-movement';
import { useBlockMotion, useListMotion } from './useListMotion';

const ended = vi.hoisted(() => vi.fn());
// The real movement, with a note of every `onEnd` it runs.
vi.mock('./list-movement', async (original) => {
  const actual = await original<typeof import('./list-movement')>();
  return {
    ...actual,
    moveRow: vi.fn((...[row, kind, options]: Parameters<typeof actual.moveRow>) =>
      actual.moveRow(row, kind, {
        ...options,
        onEnd: () => {
          ended();
          options.onEnd?.();
        },
      }),
    ),
  };
});

function List({ ids }: { ids: string[] }) {
  const { ref, children } = useListMotion<HTMLUListElement>(ids.map((id) => <li key={id}>{id}</li>));
  return <ul ref={ref}>{children}</ul>;
}

function Block({ open }: { open: boolean }) {
  const { mounted, ref } = useBlockMotion<HTMLDivElement>(open);
  return <section>{mounted ? <div ref={ref}>block</div> : null}</section>;
}

const run = () => act(() => void vi.advanceTimersByTime(5000));

beforeEach(() => {
  vi.useFakeTimers();
  ended.mockClear();
});
afterEach(() => void vi.useRealTimers());

describe.each([
  ['useListMotion', (gone: boolean) => <List ids={gone ? ['a'] : ['a', 'b']} />, 'li.ds-list-leave'],
  ['useBlockMotion', (gone: boolean) => <Block open={!gone} />, 'div.ds-list-leave'],
])('%s: a leave and the end of the component', (_, ui, leaving) => {
  it('leaves no timer and no listener when it unmounts during the leave', () => {
    const { container, rerender, unmount } = render(ui(false));
    rerender(ui(true));
    const row = container.querySelector(leaving)!;
    expect(row).not.toBeNull();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    row.dispatchEvent(new Event('animationend'));
    run();
    expect(ended).not.toHaveBeenCalled();
  });

  it('still takes the row out under StrictMode', () => {
    const { container, rerender } = render(ui(false), { wrapper: StrictMode });
    rerender(ui(true));
    expect(container.querySelector(leaving)).not.toBeNull();
    run();
    expect(container.querySelector(leaving)).toBeNull();
    expect(ended).toHaveBeenCalledTimes(1);
  });

  it('drops nothing on a rerender', () => {
    const { container, rerender } = render(ui(false));
    rerender(ui(true));
    rerender(ui(true));
    expect(vi.getTimerCount()).toBe(1);
    run();
    expect(container.querySelector(leaving)).toBeNull();
  });
});

describe('moveRow cancel', () => {
  const start = (row: HTMLElement, onEnd: () => void) => moveRow(row, 'leave', { gap: 0, movement: { start: 0, end: 0 }, onEnd });

  it('drops the timer and the listeners, and never calls onEnd', () => {
    const row = document.createElement('div');
    const onEnd = vi.fn();
    start(row, onEnd)();
    expect(vi.getTimerCount()).toBe(0);
    row.dispatchEvent(new Event('animationend'));
    row.dispatchEvent(new Event('animationcancel'));
    run();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it('called for a movement already turned round, it leaves the newer one alone', () => {
    const row = document.createElement('div');
    const first = vi.fn();
    const second = vi.fn();
    const cancelFirst = start(row, first);
    start(row, second);
    cancelFirst();
    run();
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});

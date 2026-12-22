import { act, fireEvent, render, screen } from '@testing-library/react';
import { HelpersBlock } from '../DispatchIndicator/DispatchIndicator';
import { durationMs } from '../_internal/motion';
import { useCalmRemoval } from './useCalmRemoval';

function Lines({ names, org = 'one', mine = '' }: { names: string; org?: string; mine?: string }) {
  const calm = useCalmRemoval([...names], (name) => name, { resetKey: org, removedByUser: (name) => mine.includes(name) });
  return (
    <ul ref={calm.ref}>
      {calm.items.map((name) => (
        <li key={name}>
          <button type="button">{name}</button>
        </li>
      ))}
    </ul>
  );
}

const shown = () => screen.queryAllByRole('listitem').map((li) => li.textContent).join('');
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const loop = durationMs('loop');

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('useCalmRemoval', () => {
  it('lets the first removal go at once, then groups what is due after motion.duration.loop', () => {
    const view = render(<Lines names="abcdef" />);
    let changes = 0;
    let before = shown();
    for (const names of ['bcdef', 'cdef', 'def', 'ef', 'f']) {
      view.rerender(<Lines names={names} />);
      if (shown() !== before) changes += 1;
      before = shown();
      wait(200);
    }
    expect(changes).toBe(1);
    expect(shown()).toBe('bcdef');
    wait(loop - 1000);
    expect(shown()).toBe('f');
  });

  it('keeps an ended line in its place while the pointer is over the list, and lets them go together after', () => {
    const view = render(<Lines names="abcd" />);
    fireEvent.pointerEnter(screen.getByRole('list'));
    view.rerender(<Lines names="acd" />);
    view.rerender(<Lines names="ad" />);
    wait(loop * 3);
    expect(shown()).toBe('abcd');
    fireEvent.pointerLeave(screen.getByRole('list'));
    expect(shown()).toBe('ad');
  });

  it('keeps them while keyboard focus is in the list', () => {
    const view = render(<Lines names="ab" />);
    act(() => screen.getByRole('button', { name: 'a' }).focus());
    view.rerender(<Lines names="b" />);
    wait(loop);
    expect(shown()).toBe('ab');
    act(() => screen.getByRole('button', { name: 'a' }).blur());
    wait(1);
    expect(shown()).toBe('b');
  });

  it('does not keep them for focus left by a mouse click', () => {
    const view = render(<Lines names="ab" />);
    const button = screen.getByRole('button', { name: 'a' });
    fireEvent.mouseDown(button);
    act(() => button.focus());
    expect(document.activeElement).toBe(button);
    view.rerender(<Lines names="b" />);
    expect(shown()).toBe('b');
  });

  it('keeps them for any focus where :focus-visible is not supported', () => {
    const view = render(<Lines names="ab" />);
    vi.spyOn(screen.getByRole('list'), 'querySelector').mockImplementation(() => {
      throw new SyntaxError('unknown pseudo-class');
    });
    act(() => screen.getByRole('button', { name: 'a' }).focus());
    view.rerender(<Lines names="b" />);
    wait(loop);
    expect(shown()).toBe('ab');
  });

  it('never makes a removal by the person wait, and holds nothing over to another workspace', () => {
    const view = render(<Lines names="abc" />);
    fireEvent.pointerEnter(screen.getByRole('list'));
    view.rerender(<Lines names="bc" mine="a" />);
    expect(shown()).toBe('bc');
    view.rerender(<Lines names="xy" org="two" />);
    expect(shown()).toBe('xy');
  });

  it('applies a removal at once while the document is hidden', () => {
    const view = render(<Lines names="ab" />);
    fireEvent.pointerEnter(screen.getByRole('list'));
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    view.rerender(<Lines names="b" />);
    expect(shown()).toBe('b');
  });

  it('returns the same array while nothing changes, held lines included, and works through a merged ref', () => {
    const seen: string[][] = [];
    const items = ['a', 'b'];
    const less = ['b'];
    function Block({ lines }: { lines: string[] }) {
      const calm = useCalmRemoval(lines, (name) => name);
      seen.push(calm.items);
      return <HelpersBlock ref={calm.ref} label="Helpers" head="Working" listLabel="Helpers" items={calm.items.map((id) => ({ id, state: 'working', stateLabel: 'Working', description: id }))} />;
    }
    const view = render(<Block lines={items} />);
    view.rerender(<Block lines={items} />);
    expect(seen.at(-1)).toBe(items);
    fireEvent.pointerEnter(screen.getByRole('region'));
    view.rerender(<Block lines={less} />);
    const held = seen.at(-1);
    view.rerender(<Block lines={less} />);
    expect(seen.at(-1)).toBe(held);
    expect(held).toEqual(['a', 'b']);
    fireEvent.pointerLeave(screen.getByRole('region'));
    expect(seen.at(-1)).toBe(less);
  });
});

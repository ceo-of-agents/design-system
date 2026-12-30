import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expectNoA11yViolations } from '../_internal/axe';
import { sampleNone, sampleStreams, sampleWords } from './sample';
import { StreamFilter } from './StreamFilter';
import type { StreamFilterProps } from './StreamFilter';

function Demo({ initial = [], onChange, ...props }: Partial<StreamFilterProps> & { initial?: string[]; onChange?: (next: string[]) => void }) {
  const [selected, setSelected] = useState<string[]>(initial);
  return (
    <StreamFilter
      {...sampleWords}
      streams={sampleStreams(4)}
      none={sampleNone}
      {...props}
      selected={selected}
      onSelectedChange={(next) => {
        onChange?.(next);
        setSelected(next);
      }}
    />
  );
}

const pressed = () => screen.getAllByRole('button', { pressed: true }).map((b) => b.textContent);
const names = () => screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent);

describe('StreamFilter', () => {
  it('is a named group: All, the streams in order, then no stream, with counts in their names', async () => {
    const { container } = render(<Demo />);
    expect(screen.getByRole('group', { name: 'Filter by stream' })).toBeInTheDocument();
    expect(names()).toEqual(['All', 'Beta launch 2', 'Holiday website launch 1', 'Hiring 1', 'Office move 1', 'No stream 1']);
    expect(pressed()).toEqual(['All']);
    // The measuring layer adds no second copy of the words.
    expect(screen.getAllByText('Beta launch')).toHaveLength(1);
    await expectNoA11yViolations(container);
  });

  it('keeps several chips on with the keyboard, and All clears them', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Demo onChange={onChange} />);
    await user.tab();
    await user.tab();
    await user.keyboard('{Enter}');
    await user.tab();
    await user.tab();
    await user.keyboard(' ');
    expect(onChange).toHaveBeenLastCalledWith(['s1', 's3']);
    expect(pressed()).toEqual(['Beta launch 2', 'Hiring 1']);
    await user.click(screen.getByRole('button', { name: 'All' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(pressed()).toEqual(['All']);
  });

  it('ignores ids it does not know', () => {
    render(<Demo initial={['gone']} />);
    expect(pressed()).toEqual(['All']);
  });

  describe('with a measured row', () => {
    let width = 268;
    let onWidth = 100;
    let observers: (() => void)[] = [];
    const resize = () => observers.forEach((observed) => observed());
    // jsdom has no layout: the row has `width`, each measured chip 100 (`onWidth` when on) and its name 60.
    beforeEach(() => {
      width = 268;
      onWidth = 100;
      observers = [];
      const real = window.getComputedStyle.bind(window);
      vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
        const style = real(element, pseudo);
        const size = element.matches('.ds-stream-filter__probe') ? width : element.matches('[data-measure]') ? (element.matches('.is-on') ? onWidth : 100) : element.matches('[data-measure] .ds-stream-chip__name') ? 60 : null;
        if (size !== null) Object.defineProperty(style, 'width', { value: `${size}px`, configurable: true });
        return style;
      });
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: () => void) {
            observers.push(callback);
          }
          observe() {}
          disconnect() {}
          unobserve() {}
        },
      );
      vi.stubGlobal('CSS', { escape: (value: string) => value });
    });
    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });

    const more = () => screen.getByRole('button', { name: /more streams/ });

    it('puts the streams that do not fit under "+N", named with the ones that are on', () => {
      render(<Demo />);
      expect(more()).toHaveTextContent('+3');
      expect(more()).toHaveAccessibleName('Show 3 more streams');
      expect(more()).not.toHaveAttribute('aria-pressed');
    });

    it('lists them in a popover that keeps its list and focus while ticking', async () => {
      const user = userEvent.setup();
      const { container } = render(<Demo />);
      await user.click(more());
      const boxes = () => screen.getAllByRole('checkbox').map((b) => b.closest('label')?.textContent);
      const listed = boxes();
      expect(listed).toEqual(['Holiday website launch 1', 'Hiring 1', 'Office move 1']);
      await expectNoA11yViolations(container);
      const hiring = screen.getByRole('checkbox', { name: 'Hiring 1' });
      await user.click(hiring);
      // Now on, it takes a place in the row; the list stays as it was opened.
      expect(screen.getByRole('button', { name: 'Hiring 1', pressed: true })).toBeInTheDocument();
      expect(boxes()).toEqual(listed);
      expect(hiring).toHaveFocus();
      expect(hiring).toBeChecked();
      await user.keyboard('{Escape}');
      expect(more()).toHaveFocus();
    });

    it('stays usable when nothing is hidden any more, then moves focus to the last toggled chip', async () => {
      const user = userEvent.setup();
      render(<Demo />);
      await user.click(more());
      // A wider row: every stream has its place.
      width = 600;
      act(() => resize());
      expect(screen.queryByRole('button', { name: /more streams/ })).not.toBeInTheDocument();
      await user.click(screen.getByRole('checkbox', { name: 'Office move 1' }));
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      await user.keyboard('{Escape}');
      expect(screen.getByRole('button', { name: 'Office move 1' })).toHaveFocus();
    });

    it('closes only the popover on Escape from a chip', async () => {
      const user = userEvent.setup();
      const onKeyDown = vi.fn();
      render(
        <div onKeyDown={onKeyDown}>
          <Demo />
        </div>,
      );
      await user.click(more());
      act(() => more().focus());
      await user.keyboard('{Escape}');
      expect(more()).toHaveAttribute('aria-expanded', 'false');
      expect(onKeyDown).not.toHaveBeenCalled();
      expect(more()).toHaveFocus();
      // Closed: Escape is for what holds the row again.
      await user.keyboard('{Escape}');
      expect(onKeyDown).toHaveBeenCalledTimes(1);
    });

    describe('onUnfilteredChange', () => {
      it('is not called before the row is measured', () => {
        width = 0;
        const report = vi.fn();
        render(<Demo onUnfilteredChange={report} />);
        expect(report).not.toHaveBeenCalled();
        width = 268;
        act(() => resize());
        expect(report.mock.calls).toEqual([[['s1']]]);
      });

      it('reports once, and not while chips are toggled, although the drawn row changes', async () => {
        onWidth = 160;
        const report = vi.fn();
        const user = userEvent.setup();
        render(<Demo onUnfilteredChange={report} />);
        expect(report.mock.calls).toEqual([[['s1']]]);
        await user.click(more());
        // A stream from "+N": it takes a place in the row, but not in the row with no chip on.
        await user.click(screen.getByRole('checkbox', { name: 'Office move 1' }));
        expect(screen.getByRole('button', { name: 'Office move 1', pressed: true })).toBeInTheDocument();
        await user.keyboard('{Escape}');
        // The drawn row did change: the wider chip pushed the first stream under "+N".
        expect(screen.queryByRole('button', { name: 'Beta launch 2' })).not.toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'No stream 1' }));
        await user.click(screen.getByRole('button', { name: 'Office move 1' }));
        await user.click(screen.getByRole('button', { name: 'No stream 1' }));
        await user.click(screen.getByRole('button', { name: 'All' }));
        expect(report).toHaveBeenCalledTimes(1);
      });

      it('gives the same answer when it is mounted with chips on', () => {
        onWidth = 160;
        const report = vi.fn();
        render(<Demo initial={['s4', 'none']} onUnfilteredChange={report} />);
        expect(screen.getByRole('button', { name: 'Office move 1', pressed: true })).toBeInTheDocument();
        expect(report.mock.calls).toEqual([[['s1']]]);
      });

      it('reports again when the width or the streams change', () => {
        const report = vi.fn();
        const { rerender } = render(<Demo onUnfilteredChange={report} />);
        width = 600;
        act(() => resize());
        expect(report.mock.calls).toEqual([[['s1']], [['s1', 's2', 's3', 's4']]]);
        rerender(<Demo onUnfilteredChange={report} streams={sampleStreams(3)} />);
        expect(report.mock.calls.at(-1)).toEqual([['s1', 's2', 's3']]);
        expect(report).toHaveBeenCalledTimes(3);
        rerender(<Demo onUnfilteredChange={report} streams={[]} />);
        expect(report.mock.calls.at(-1)).toEqual([[]]);
        expect(report).toHaveBeenCalledTimes(4);
      });

      it('reports an empty list of streams once measured', () => {
        const report = vi.fn();
        render(<Demo onUnfilteredChange={report} streams={[]} />);
        expect(report.mock.calls).toEqual([[[]]]);
      });

      it('takes a new callback on each render, and one that sets state, without further calls', async () => {
        const report = vi.fn();
        const user = userEvent.setup();
        function Consumer() {
          const [ids, setIds] = useState<string[]>([]);
          const [renders, setRenders] = useState(0);
          return (
            <>
              <button type="button" onClick={() => setRenders(renders + 1)}>Render again</button>
              <output>{ids.join(',')}</output>
              <Demo
                onUnfilteredChange={(next) => {
                  report(next);
                  setIds(next);
                }}
              />
            </>
          );
        }
        render(<Consumer />);
        await user.click(screen.getByRole('button', { name: 'Render again' }));
        expect(report).toHaveBeenCalledTimes(1);
        expect(screen.getByText('s1')).toBeInTheDocument();
      });

      it('adds no probe without the callback', () => {
        const { container } = render(<Demo />);
        expect(container.querySelector('[data-measure^="u:"]')).toBeNull();
      });
    });

    it('keeps focus on a chip through a resize, and moves it to "+N" when the chip goes there', () => {
      width = 600;
      render(<Demo />);
      const first = screen.getByRole('button', { name: 'Beta launch 2' });
      const hiring = screen.getByRole('button', { name: 'Hiring 1' });
      act(() => hiring.focus());
      width = 500;
      act(() => resize());
      expect(screen.getByRole('button', { name: 'Hiring 1' })).toBe(hiring);
      expect(hiring).toHaveFocus();
      width = 268;
      act(() => resize());
      expect(screen.getByRole('button', { name: 'Beta launch 2' })).toBe(first);
      expect(more()).toHaveFocus();
    });
  });
});

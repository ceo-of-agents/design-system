import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { useRef } from 'react';
import { DispatchList, HelpersBlock } from '../DispatchIndicator/DispatchIndicator';
import type { DispatchItem } from '../DispatchIndicator/DispatchIndicator';
import { helper, otherHelper, own, runs, same, trial } from '../DispatchIndicator/story-data';
import { ProcessLine, ProcessLineList, processIcons } from './ProcessLine';
import { expectNoA11yViolations } from '../_internal/axe';
import { readSrc } from '../../../test/css-helpers';

/** What is drawn in the panel: without the tooltips and the words for screen readers only. */
const visible = (container: HTMLElement) => {
  const copy = container.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[role="tooltip"], .ds-visually-hidden').forEach((e) => e.remove());
  return copy.textContent ?? '';
};
const lineButtons = () => screen.getAllByRole('button');

describe('processIcons', () => {
  it('maps each kind to its icon', () => {
    expect(processIcons).toEqual({ worker: 'pencil', reader: 'glasses', scheduled: 'clock', observer: 'hat-glasses', other: 'briefcase' });
  });

  it('is the only place a component names the observer icon', () => {
    const root = join(__dirname, '..');
    const users = readdirSync(root, { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.tsx?$/.test(f) && !/\.(test|stories)\.tsx?$/.test(f) && !f.startsWith('Icon'))
      .filter((f) => readFileSync(join(root, f), 'utf8').includes("'hat-glasses'"));
    expect(users).toEqual(['ProcessLine/ProcessLine.tsx']);
  });
});

describe('ProcessLine', () => {
  it('draws the icon of the kind, hidden and without a control of its own', () => {
    const { container } = render(<ProcessLine kind="worker" kindLabel="Worker" title="Check the contrast" model="Sonnet" time="26 s" />);
    expect(container.querySelector('.ds-process__icon')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.ds-process__icon svg')).toHaveClass('ds-icon--16');
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.querySelectorAll('[role="tooltip"]')).toHaveLength(1);
    expect(container.querySelector('.ds-process__icon [role="tooltip"]')).toBeNull();
  });

  it('reads the kind before the title when there is no button, and hides the time', () => {
    const { container } = render(<ProcessLine kind="worker" kindLabel="Worker" title="Check the contrast" model="Sonnet" time="26 s" />);
    expect(container.querySelector('.ds-process__title')!.textContent).toBe('Worker: Check the contrast');
    expect(container.querySelector('.ds-process__time')).toHaveAttribute('aria-hidden', 'true');
    expect(visible(container)).toBe('Check the contrastSonnet, 26 s');
  });

  it('names the button with title, state, model, kind and helpers, and no time', () => {
    render(<ProcessLine kind="reader" kindLabel="Reader" title="Read the notes" state={{ tone: 'working', label: 'Working' }} model="Sonnet" fullModel="Sonnet 5.6" time="32 s" helpersCount="2 helpers" onOpen={() => {}} />);
    expect(screen.getByRole('button')).toHaveAccessibleName('Read the notes. Working, Sonnet, Reader, 2 helpers');
  });

  it('does not say the name of another kind twice', () => {
    render(<ProcessLine kind="other" kindLabel="designer" agentName="designer" title="Draw the page" state={{ tone: 'working', label: 'Working' }} model="Sonnet" onOpen={() => {}} />);
    expect(screen.getByRole('button')).toHaveAccessibleName('Draw the page. Working, designer, Sonnet');
  });

  it('takes ariaLabel as it is', () => {
    render(<ProcessLine title="Morning summary" ariaLabel="Morning summary. Scheduled task on trial" onOpen={() => {}} />);
    expect(screen.getByRole('button')).toHaveAccessibleName('Morning summary. Scheduled task on trial');
  });

  it('has one tooltip with the title, kind and full model, now and the extra words', async () => {
    const user = userEvent.setup();
    const { container } = render(<ProcessLine kind="worker" kindLabel="Worker" title="Check the contrast" model="Sonnet" fullModel="Sonnet 5.6" now="Now: running the tests" tooltip="From the last run." onOpen={() => {}} />);
    expect(container.querySelectorAll('[role="tooltip"]')).toHaveLength(1);
    await user.tab();
    const tip = await screen.findByRole('tooltip');
    expect(Array.from(tip.querySelectorAll('.ds-process__tip-line'), (l) => l.textContent)).toEqual(['Check the contrast', 'Worker, Sonnet 5.6', 'Now: running the tests', 'From the last run.']);
  });

  it.each([
    ['family', 'Worker, Sonnet, 26 s'],
    ['full', 'Worker, Sonnet 5.6, 26 s'],
  ] as const)('with showKind="%s" writes the kind, reads the time and has no tooltip', (showKind, meta) => {
    const { container } = render(<ProcessLine showKind={showKind} kind="worker" kindLabel="Worker" title="Check the contrast" model="Sonnet" fullModel="Sonnet 5.6" time="26 s" />);
    expect(container.querySelector('.ds-process__meta')!.textContent).toBe(meta);
    expect(container.querySelector('.ds-process__time')).not.toHaveAttribute('aria-hidden');
    expect(container.querySelector('[role="tooltip"]')).toBeNull();
    expect(container.querySelector('.ds-visually-hidden')).toBeNull();
  });

  it('writes state, agent name, model and time with no space before a comma', () => {
    const { container } = render(<ProcessLine kind="other" kindLabel="designer" agentName="designer" title="Draw" state={{ tone: 'working', label: 'Working' }} model="Sonnet" time="15 s" />);
    expect(container.querySelector('.ds-process__meta')!.textContent).toBe('Working, designer, Sonnet, 15 s');
    expect(container.textContent).not.toContain(' ,');
  });

  it('keeps its icon and title nodes when the state changes', () => {
    const line = (tone: 'working' | 'done', label: string) => <ProcessLine kind="scheduled" title="Morning summary" state={{ tone, label }} onOpen={() => {}} />;
    const { container, rerender } = render(line('working', 'On trial'));
    const icon = container.querySelector('.ds-process__icon svg');
    const title = container.querySelector('.ds-process__title');
    const mark = container.querySelector('.ds-status-mark');
    rerender(line('done', 'Trial done'));
    expect(container.querySelector('.ds-process__icon svg')).toBe(icon);
    expect(container.querySelector('.ds-process__title')).toBe(title);
    expect(container.querySelector('.ds-status-mark')).toBe(mark);
    expect(mark).toHaveClass('ds-status-mark--done', 'ds-status-mark--fade-1');
  });

  it('shows the hint under the line', () => {
    const { container } = render(<ProcessLine title="Check the links" hint="May be stuck: 14 min quiet" />);
    expect(container.querySelector('.ds-process__hint')).toHaveTextContent('May be stuck: 14 min quiet');
    expect(container.querySelector('.ds-process__hint svg')).toHaveClass('ds-icon--12');
  });

  it('is at least the hit target and underlines the title on hover; "now" is drawn only in a wide panel', () => {
    const css = readSrc('components/ProcessLine/ProcessLine.css');
    expect(css).toMatch(/\.ds-process__button \{[^}]*min-height: var\(--size-hit-min\)/);
    expect(css).toMatch(/\.ds-process__button:hover \.ds-process__title \{ text-decoration: underline; \}/);
    expect(css).toMatch(/\.ds-process__now \{ display: none;/);
    expect(css).toMatch(/@container ds-side-panel \(min-width: 400px\) \{\s*\.ds-process__now \{ display: block; \}/);
    expect(css).not.toMatch(/\.ds-process__icon[^{]*:hover|\.ds-process__icon \{[^}]*cursor/);
  });
});

/** jsdom has no layout: every character is 10 px wide, the box of the model is `room` px and the ellipsis 10 px. */
describe('a cut name and model', () => {
  const layout = (room: number) => {
    const at = (left: number, width: number) => ({ left, right: left + width, width }) as DOMRect;
    const range = Range.prototype as { getBoundingClientRect?: () => DOMRect };
    range.getBoundingClientRect = function (this: Range) {
      return at(this.startOffset * 10, this.toString().length * 10);
    };
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(at(0, room));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ measureText: () => ({ width: 10 }) } as unknown as CanvasRenderingContext2D);
  };
  afterEach(() => {
    vi.restoreAllMocks();
    delete (Range.prototype as { getBoundingClientRect?: () => DOMRect }).getBoundingClientRect;
  });
  const line = (time: string) => <ProcessLine kind="other" agentName="Designer" title="Draw" model="Sonnet" time={time} onOpen={() => {}} />;

  it('ends the box at the ellipsis, so the comma follows it, and keeps the whole text', () => {
    layout(105);
    const { container, rerender } = render(line('1 min 7 s'));
    const who = container.querySelector<HTMLElement>('.ds-process__who')!;
    // Nine characters and the ellipsis, plus half a pixel.
    expect(who.style.maxWidth).toBe('100.5px');
    rerender(line('1 min 8 s'));
    expect(who.style.maxWidth).toBe('100.5px');
    expect(container.querySelector('.ds-process__meta')!.textContent).toBe('Designer, Sonnet, 1 min 8 s');
    expect(screen.getByRole('button')).toHaveAccessibleName('Draw. Designer, Sonnet');
  });

  it('leaves the box alone when nothing is cut', () => {
    layout(400);
    const { container } = render(line('1 min 7 s'));
    expect(container.querySelector<HTMLElement>('.ds-process__who')!.style.maxWidth).toBe('');
  });
});

describe('ProcessLineList', () => {
  it('is a named list of helper lines, not buttons, and nothing when empty', () => {
    const { container, rerender } = render(<ProcessLineList label="Helpers" items={[helper(same, 'a', 'worker', 'Check the contrast', '26 s')]} />);
    expect(within(screen.getByRole('list', { name: 'Helpers' })).getAllByRole('listitem')).toHaveLength(1);
    expect(container.querySelector('.ds-process')).toHaveClass('ds-process--helper');
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<ProcessLineList label="Helpers" items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('the panel', () => {
  it('has a mark per run, an icon per helper and a title for each; the kind words are not drawn', () => {
    const { container } = render(<DispatchList label="Tasks" items={runs(same)} />);
    expect(container.querySelectorAll('.ds-status-mark')).toHaveLength(4);
    expect(container.querySelectorAll('.ds-process__icon svg')).toHaveLength(8);
    expect(container.querySelectorAll('.ds-process__title')).toHaveLength(12);
    expect(visible(container)).not.toMatch(/worker|reader/i);
    expect(container.textContent).not.toContain(' ,');
    // In the tooltip and for screen readers.
    expect(container.querySelector('.ds-process-list [role="tooltip"]')).toHaveTextContent('Worker, Sonnet 5');
    expect(container.querySelector('.ds-process-list .ds-visually-hidden')!.textContent).toBe('Worker: ');
    expect(lineButtons()).toHaveLength(4);
    expect(lineButtons()[0]).toHaveAccessibleName('Fix the images in the long answers. Working, 2 helpers');
    expect(container.querySelectorAll('[role="tooltip"]')).toHaveLength(12);
  });

  it('keeps "now" to the tooltip for a run with helpers', () => {
    const { container } = render(<DispatchList label="Tasks" items={[...runs(same).slice(0, 1), { id: 'x', state: 'working', stateLabel: 'Working', description: 'Alone', now: 'Now: reading' }]} />);
    const rows = container.querySelectorAll('.ds-dispatch-row');
    expect(rows[0]!.querySelector('.ds-dispatch-row__button ~ .ds-process__now')).toBeNull();
    expect(rows[1]!.querySelector('.ds-process__now')).toHaveTextContent('Now: reading');
  });

  it('draws the helpers, then the detail, under the run', () => {
    const { container } = render(<DispatchList label="Tasks" items={[{ ...runs(same)[0]!, detail: <p>Note</p> }]} />);
    const more = container.querySelector('.ds-dispatch-row__more')!;
    expect(Array.from(more.children, (c) => c.className)).toEqual(['ds-process-list', 'ds-dispatch-row__detail']);
  });

  it('the block head has no mark and can take the focus from code', () => {
    const { container } = render(<HelpersBlock label="Helpers" head="Robin: 1 at work" listLabel="Lines" items={own(same, 1)} />);
    expect(container.querySelector('.ds-helpers__head .ds-status-mark')).toBeNull();
    expect(screen.getByRole('status')).toHaveAttribute('tabindex', '-1');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <>
        <DispatchList label="Tasks" items={[...runs(same), trial(same, 'running')]} />
        <HelpersBlock label="Helpers" head="Robin: 1 at work" listLabel="Lines" items={own(same, 1)} />
        <ProcessLineList label="In the sheet" showKind="full" items={[otherHelper(same, 'o', 'Translate', '15 s')]} />
      </>,
    );
    await expectNoA11yViolations(container);
  });
});

describe('focus when the line that has it goes', () => {
  const line = (id: string): DispatchItem => ({ id, state: 'working', stateLabel: 'Working', description: `Task ${id}` });
  const button = (id: string) => screen.getByRole('button', { name: `Task ${id}. Working` });
  const motion = (reduced: boolean) =>
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduced && query.includes('reduce'), media: query, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, onchange: null, dispatchEvent: () => false }));
  afterEach(() => vi.unstubAllGlobals());

  function Tasks({ ids }: { ids: string[] }) {
    const fallback = useRef<HTMLButtonElement>(null);
    return (
      <>
        <button ref={fallback} type="button">Section</button>
        <DispatchList label="Tasks" items={ids.map(line)} fallbackFocus={fallback} />
      </>
    );
  }

  describe.each([
    ['with the exit animation', false],
    ['under reduced motion', true],
  ])('%s', (_name, reduced) => {
    it.each([
      ['the next line', ['a', 'b', 'c'], 'b', ['a', 'c'], 'Task c. Working'],
      ['else the previous line', ['a', 'b'], 'b', ['a'], 'Task a. Working'],
      ['else the fallback', ['a'], 'a', [], 'Section'],
    ])('goes to %s', (_to, before, focused, after, target) => {
      motion(reduced);
      const { rerender } = render(<Tasks ids={before} />);
      act(() => button(focused).focus());
      rerender(<Tasks ids={after} />);
      expect(screen.getByRole('button', { name: target })).toHaveFocus();
    });
  });

  it('goes to the head of the Helpers block', () => {
    const block = (ids: string[]) => <HelpersBlock label="Helpers" head="At work" listLabel="Lines" items={ids.map(line)} />;
    const { rerender } = render(block(['a']));
    act(() => button('a').focus());
    rerender(block([]));
    expect(screen.getByRole('status')).toHaveFocus();
  });

  it('goes to fallbackFocus when the block closes around it', () => {
    function Panel({ open }: { open: boolean }) {
      const fallback = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button ref={fallback} type="button">Section</button>
          <HelpersBlock open={open} label="Helpers" head="At work" listLabel="Lines" items={[line('a')]} fallbackFocus={fallback} />
        </>
      );
    }
    const { rerender } = render(<Panel open />);
    act(() => button('a').focus());
    rerender(<Panel open={false} />);
    expect(screen.getByRole('button', { name: 'Section' })).toHaveFocus();
  });

  it('leaves the focus alone when another line goes', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Tasks ids={['a', 'b']} />);
    await user.tab();
    await user.tab();
    rerender(<Tasks ids={['a']} />);
    expect(button('a')).toHaveFocus();
  });
});

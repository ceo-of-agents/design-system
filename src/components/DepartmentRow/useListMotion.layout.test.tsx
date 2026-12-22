import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, render } from '@testing-library/react';
import { tokens } from '../../tokens';
import { DispatchList, HelpersBlock } from '../DispatchIndicator/DispatchIndicator';
import { WaitingCard } from '../WaitingCard/WaitingCard';
import { sampleLabels } from '../WaitingCard/sample';
import { WaitingList } from '../WaitingList/WaitingList';
import { DepartmentList, DepartmentRow } from './DepartmentRow';

/*
 * jsdom has no layout, so these tests give it a small one: a block of `above` px, then the list, its rows stacked with a
 * row gap. Nothing is positioned, so every `offsetTop` counts from the body, as in a real page. A row marked
 * `data-folded` stands for one whose CSS fold has ended: no height, and the gap it was told to close is closed.
 */
const ROW = 36;
const GAP = 4;
let above = 0;
let hidden = false;
let glides: { row: string; from: string }[] = [];

const nameOf = (row: Element) => row.querySelector('.ds-dept-row__name')?.textContent ?? '';
// `data-h` stands for the height of a row half way through its movement.
const heightOf = (row: HTMLElement) => (hidden || row.dataset.folded !== undefined ? 0 : Number(row.dataset.h ?? ROW));
function topOf(el: HTMLElement): number {
  if (hidden) return 0;
  if (el.tagName === 'UL') return above;
  const list = el.parentElement as HTMLElement;
  let top = list.offsetTop;
  for (const row of Array.from(list.children) as HTMLElement[]) {
    if (row === el) break;
    top += heightOf(row) + GAP - (row.dataset.folded === undefined ? 0 : parseFloat(row.style.getPropertyValue('--ds-leave-gap') || '0'));
  }
  return top;
}

beforeEach(() => {
  above = 0;
  hidden = false;
  glides = [];
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) { return topOf(this); });
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) { return this.tagName === 'LI' ? heightOf(this) : 0; });
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockImplementation(() => document.body);
  HTMLElement.prototype.animate = function (this: HTMLElement, frames: Keyframe[] | PropertyIndexedKeyframes | null) {
    glides.push({ row: nameOf(this), from: String((frames as Keyframe[])[0]?.translate) });
    return {} as Animation;
  };
});

afterEach(() => {
  delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const list = (names: string, note = '') => (
  <DepartmentList label="Departments" style={{ rowGap: `${GAP}px` }}>
    {[...names].map((name) => <DepartmentRow key={name} name={name} role={`Role${note}`} />)}
  </DepartmentList>
);
const rows = (container: HTMLElement) => Array.from(container.querySelectorAll<HTMLElement>('li'));
const row = (container: HTMLElement, name: string) => rows(container).find((li) => nameOf(li) === name)!;
const places = (container: HTMLElement) => Object.fromEntries(rows(container).map((li) => [nameOf(li), li.offsetTop]));
const wait = (ms = 1000) => act(() => { vi.advanceTimersByTime(ms); });

describe('list motion places', () => {
  it('does not glide when content above the list appeared or went since the last render', () => {
    const view = render(list('abc'));
    view.rerender(list('abc', '1'));
    above = 120;
    view.rerender(list('abc', '2'));
    above = 0;
    view.rerender(list('abc', '3'));
    expect(glides).toEqual([]);
  });

  it('does not glide when content above the list changes in the same render', () => {
    // A sibling before the list: its ref is set after the DOM changed and before the list's layout effect runs.
    const page = (note: string, height: number) => (
      <div>
        <p key={height} ref={(el) => { if (el) above = height; }} />
        {list('abc', note)}
      </div>
    );
    const view = render(page('1', 0));
    view.rerender(page('2', 60));
    expect(places(view.container).a).toBe(60);
    expect(glides).toEqual([]);
  });

  it('closes a removed row once: its gap folds with it and nothing glides when it is taken out', () => {
    const view = render(list('abc'));
    view.rerender(list('abc', '1'));
    view.rerender(list('ac', '1'));
    const leaving = row(view.container, 'b');
    expect(leaving.style.getPropertyValue('--ds-leave-gap')).toBe(`${GAP}px`);
    leaving.dataset.folded = '';
    const folded = places(view.container);
    wait();
    expect(rows(view.container)).toHaveLength(2);
    expect(places(view.container)).toEqual({ a: folded.a, c: folded.c });
    view.rerender(list('ac', '2'));
    expect(glides).toEqual([]);
  });

  it('a render in the middle of the exit changes nothing and keeps the same nodes', () => {
    const view = render(list('abc'));
    const [a, b, c] = rows(view.container);
    view.rerender(list('ac'));
    wait(100);
    b!.dataset.folded = '';
    view.rerender(list('ac', '1'));
    expect(rows(view.container)).toEqual([a, b, c]);
    expect(b).toHaveClass('ds-list-leave');
    expect(glides).toEqual([]);
  });

  it('keeps the order of rows that leave one after the other, and each goes on its own time', () => {
    const view = render(list('abcd'));
    view.rerender(list('acd'));
    wait(80);
    view.rerender(list('ad'));
    expect(rows(view.container).map(nameOf)).toEqual(['a', 'b', 'c', 'd']);
    // Both folds have ended by the time each row is taken out.
    for (const name of ['b', 'c']) row(view.container, name).dataset.folded = '';
    wait(durationOfExit() - 80);
    expect(rows(view.container).map(nameOf)).toEqual(['a', 'c', 'd']);
    wait(80);
    expect(rows(view.container).map(nameOf)).toEqual(['a', 'd']);
    expect(glides).toEqual([]);
  });

  it('closes one gap fewer than the rows when every row leaves', () => {
    const view = render(list('abc'));
    view.rerender(list(''));
    expect(rows(view.container).map((li) => li.style.getPropertyValue('--ds-leave-gap'))).toEqual(['0px', '4px', '4px']);
  });

  it('turns a row that comes back while leaving round from where it is, and the old timer does not take it', () => {
    const view = render(list('abc'));
    view.rerender(list('ac'));
    wait(100);
    const back = row(view.container, 'b');
    back.dataset.h = '12';
    view.rerender(list('abc'));
    expect(back).not.toHaveClass('ds-list-leave');
    expect(back).not.toHaveAttribute('inert');
    expect(back).toHaveClass('ds-list-enter');
    expect(back.style.getPropertyValue('--ds-from-height')).toBe('12px');
    expect(back.style.getPropertyValue('--ds-enter-height')).toBe(`${ROW}px`);
    wait(1000);
    expect(rows(view.container)).toHaveLength(3);
    expect(back).not.toHaveClass('ds-list-enter');
  });

  it('does not glide a list that is hidden or was hidden', () => {
    const view = render(list('abc'));
    hidden = true;
    view.rerender(list('abc', '1'));
    hidden = false;
    view.rerender(list('abc', '2'));
    expect(glides).toEqual([]);
  });

  it('folds the gap in CSS, in lists that can close it', () => {
    const css = (path: string) => readFileSync(join(__dirname, path), 'utf8');
    expect(css('DepartmentRow.css')).toContain('margin-block-end: calc(var(--ds-leave-gap) * -1)');
    // A grid track ignores the negative margin of a row folded to nothing.
    expect(css('../TimelineRow/TimelineRow.css')).toMatch(/\.ds-timeline-topics \{[^}]*display: flex;/);
  });

  it('glides rows only when their order changes, not when another row pushes or pulls them', () => {
    above = 50;
    const view = render(list('abc'));
    view.rerender(list('cba'));
    expect(glides).toEqual([{ row: 'c', from: '0 80px' }, { row: 'a', from: '0 -80px' }]);
    glides = [];
    view.rerender(list('cxba'));
    view.rerender(list('xba'));
    wait();
    expect(glides).toEqual([]);
  });
});

/** What a browser reports when the keyframes `name` end or are cancelled on an element. */
const report = (element: Element, type: 'animationend' | 'animationcancel', name: string) =>
  act(() => {
    element.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { animationName: name }));
  });
const from = (element: HTMLElement, name: string) => element.style.getPropertyValue(`--ds-from-${name}`);
const css = (path: string) => readFileSync(join(__dirname, path), 'utf8');

describe('one movement per line', () => {
  it('opens a new row from no height and a closed gap, with no slide and no stagger', () => {
    const view = render(list('ab'));
    view.rerender(list('abcd'));
    for (const name of ['c', 'd']) {
      const added = row(view.container, name);
      expect(added).toHaveClass('ds-list-enter');
      expect(added).not.toHaveClass('ds-enter');
      expect(from(added, 'height')).toBe('0px');
      expect(from(added, 'margin-end')).toBe(`-${GAP}px`);
      expect(added.style.getPropertyValue('--ds-enter-height')).toBe(`${ROW}px`);
      expect(added.style.getPropertyValue('--ds-list-delay')).toBe('0ms');
      expect(added.style.getPropertyValue('--ds-stagger-index')).toBe('');
    }
    report(row(view.container, 'c'), 'animationend', 'ds-list-enter');
    expect(row(view.container, 'c')).not.toHaveClass('ds-list-enter');
    expect(row(view.container, 'c').getAttribute('style') ?? '').toBe('');
  });

  it('opens no extra gap for the first row of an empty list', () => {
    const view = render(list(''));
    view.rerender(list('ab'));
    expect(rows(view.container).map((li) => from(li, 'margin-end'))).toEqual(['0px', `-${GAP}px`]);
  });

  it('closes a row and fades it at the same time, with base and move, and takes it out when the fold ends', () => {
    const view = render(list('abc'));
    view.rerender(list('ac'));
    const leaving = row(view.container, 'b');
    report(leaving, 'animationend', 'ds-list-fade-out');
    expect(rows(view.container)).toHaveLength(3);
    report(leaving, 'animationend', 'ds-list-fold');
    expect(rows(view.container)).toHaveLength(2);
    expect(css('DepartmentRow.css')).toContain('ds-list-fold var(--motion-duration-base) var(--motion-easing-move) both;');
  });

  it('takes a row out when its animation is cancelled, and by a timer when nothing is reported', () => {
    const view = render(list('abc'));
    view.rerender(list('ac'));
    report(row(view.container, 'b'), 'animationcancel', 'ds-list-fold');
    expect(rows(view.container)).toHaveLength(2);
    view.rerender(list('a'));
    wait(parseInt(tokens.motion.duration.base.value, 10) + parseInt(tokens.motion.duration.fast.value, 10));
    expect(rows(view.container)).toHaveLength(1);
  });

  it('makes a row added during a movement wait for its end, together with the next one', () => {
    const view = render(list('a'));
    view.rerender(list('ab'));
    wait(50);
    view.rerender(list('abc'));
    wait(50);
    view.rerender(list('abcd'));
    const delay = (name: string) => row(view.container, name).style.getPropertyValue('--ds-list-delay');
    expect([delay('b'), delay('c'), delay('d')]).toEqual(['0ms', '150ms', '100ms']);
    expect(from(row(view.container, 'b'), 'height')).toBe('0px');
  });

  it('turns a row removed while it appears back from where it is', () => {
    const view = render(list('a'));
    view.rerender(list('ab'));
    const added = row(view.container, 'b');
    added.dataset.h = '20';
    wait(80);
    view.rerender(list('a'));
    expect(added).toHaveClass('ds-list-leave');
    expect(added).not.toHaveClass('ds-list-enter');
    expect(from(added, 'height')).toBe('20px');
  });

  it.each([
    ['a closed section', 'ds-fold'],
    ['a section that is opening or closing', 'ds-panel-section is-animating'],
  ])('applies changes at once in %s', (_, className) => {
    const page = (names: string) => <div className={className}>{list(names)}</div>;
    const view = render(page('ab'));
    view.rerender(page('bc'));
    expect(rows(view.container).map(nameOf)).toEqual(['b', 'c']);
    expect(view.container.querySelector('.ds-list-enter, .ds-list-leave, .ds-enter')).toBeNull();
  });

  it('applies changes at once while the document is hidden', () => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    const view = render(list('ab'));
    view.rerender(list('bc'));
    expect(rows(view.container).map(nameOf)).toEqual(['b', 'c']);
    expect(view.container.querySelector('.ds-list-enter, .ds-list-leave, .ds-enter')).toBeNull();
  });

  const task = (id: string) => ({ id, state: 'working' as const, stateLabel: 'Working', description: `Task ${id}` });
  const nested = (names: string, tasks: string) => (
    <DepartmentList label="Departments">
      {[...names].map((name) => (name === 't' ? <li key={name}><DispatchList label="Tasks" items={[...tasks].map(task)} /></li> : <DepartmentRow key={name} name={name} role="Role" />))}
    </DepartmentList>
  );
  const tasks = (container: HTMLElement) => Array.from(container.querySelectorAll<HTMLElement>('.ds-dispatch-row'));

  it('moves only the wrapper when a list of tasks comes or goes with its row', () => {
    const view = render(nested('a', ''));
    view.rerender(nested('at', '12'));
    expect(view.container.querySelectorAll('.ds-list-enter')).toHaveLength(1);
    wait();
    view.rerender(nested('a', ''));
    expect(view.container.querySelectorAll('.ds-list-leave')).toHaveLength(1);
    expect(tasks(view.container)).toHaveLength(2);
  });

  it('keeps a task added while its wrapper appears waiting for the wrapper', () => {
    const view = render(nested('a', ''));
    view.rerender(nested('at', '1'));
    wait(60);
    view.rerender(nested('at', '12'));
    expect(tasks(view.container)[1]!.style.getPropertyValue('--ds-list-delay')).toBe('140ms');
  });

  const helpers = (open: boolean, ids: string) => (
    <div style={{ rowGap: '32px' }}>
      <HelpersBlock open={open} label="Helpers of Robin" head={open ? 'Robin: helpers' : ''} listLabel="Helpers" items={[...ids].map(task)} />
      <p>Below</p>
    </div>
  );

  it('opens and closes the helpers block with the gap around it, keeping what it showed', () => {
    const view = render(helpers(false, ''));
    expect(view.container.querySelector('.ds-helpers')).toBeNull();
    view.rerender(helpers(true, '1'));
    const block = view.container.querySelector<HTMLElement>('.ds-helpers')!;
    expect(block).toHaveClass('ds-list-enter');
    expect(from(block, 'margin-end')).toBe('-32px');
    wait();
    view.rerender(helpers(false, ''));
    expect(block).toHaveClass('ds-list-leave');
    expect(block).toHaveAttribute('inert');
    expect(block).toHaveTextContent('Robin: helpers');
    expect(tasks(view.container)).toHaveLength(1);
    expect(block.style.getPropertyValue('--ds-leave-gap')).toBe('32px');
    report(block, 'animationend', 'ds-list-fold');
    expect(view.container.querySelector('.ds-helpers')).toBeNull();
  });

  it('shows the block again from where it is when it is wanted back, and does not enter a block open at mount', () => {
    const view = render(helpers(true, '1'));
    const block = view.container.querySelector<HTMLElement>('.ds-helpers')!;
    expect(block).not.toHaveClass('ds-list-enter');
    view.rerender(helpers(false, ''));
    view.rerender(helpers(true, '12'));
    expect(block).toHaveClass('ds-list-enter');
    expect(block).not.toHaveAttribute('inert');
    wait();
    expect(view.container.querySelector('.ds-helpers')).toBe(block);
  });

  it('keeps the lines of a task inside its row, in one list', () => {
    const view = render(<DispatchList label="Tasks" items={[{ ...task('1'), detail: <p>Two helpers</p> }, task('2')]} />);
    expect(view.container.querySelectorAll('ul')).toHaveLength(1);
    expect(tasks(view.container)[0]).toHaveTextContent('Two helpers');
  });

  it('opens the space of a card that arrives (fold) and closes its gap when it leaves', () => {
    const cards = (titles: string[]) => (
      <WaitingList title="Waiting" count={titles.length} countLabel="waiting" focusViewLabel="Open" emptyLabel="Nothing">
        {titles.map((t) => <WaitingCard key={t} kind="neutral" title={t} labels={sampleLabels} />)}
      </WaitingList>
    );
    const view = render(cards(['First']));
    expect(view.container.querySelector('.ds-list-enter')).toBeNull();
    view.rerender(cards(['First', 'Second']));
    const added = view.container.querySelectorAll('li.ds-waiting-list__item')[1]!;
    expect(added).toHaveClass('ds-list-enter', 'ds-list-enter--fold');
    // A card the caller has removed already ran its own exit: its slot goes at once.
    view.rerender(cards(['Second']));
    expect(view.container.querySelectorAll('li')).toHaveLength(1);
    expect(css('../WaitingCard/WaitingCard.css')).toMatch(/\.is-leaving \.ds-waiting-card__inner \{\s*padding-block: 0;/);
    expect(css('../WaitingList/WaitingList.css')).toMatch(/:has\(> \.ds-waiting-card\.is-leaving\):not\(:only-child\) \{\s*margin-block-end/);
  });
});

/** The longest a removed row stays when no end is reported: its movement (base) and a margin (fast). */
function durationOfExit(): number {
  return parseInt(tokens.motion.duration.base.value, 10) + parseInt(tokens.motion.duration.fast.value, 10);
}

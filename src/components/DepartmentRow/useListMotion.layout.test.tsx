import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, render } from '@testing-library/react';
import { tokens } from '../../tokens';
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
const heightOf = (row: HTMLElement) => (hidden || row.dataset.folded !== undefined ? 0 : ROW);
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

  it('shows a row that comes back while it was leaving, and the old timer does not take it', () => {
    const view = render(list('abc'));
    view.rerender(list('ac'));
    wait(100);
    view.rerender(list('abc'));
    const back = row(view.container, 'b');
    expect(back).not.toHaveClass('ds-list-leave');
    expect(back).not.toHaveAttribute('inert');
    view.rerender(list('ac'));
    wait(durationOfExit() - 50);
    expect(rows(view.container)).toHaveLength(3);
    wait(50);
    expect(rows(view.container)).toHaveLength(2);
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

  it('still glides rows that are reordered, or pushed by a row that enters', () => {
    above = 50;
    const view = render(list('abc'));
    view.rerender(list('cba'));
    expect(glides).toEqual([{ row: 'c', from: '0 80px' }, { row: 'a', from: '0 -80px' }]);
    glides = [];
    view.rerender(list('cxba'));
    expect(glides).toEqual([{ row: 'b', from: '0 -40px' }, { row: 'a', from: '0 -40px' }]);
    expect(row(view.container, 'x')).toHaveClass('ds-enter');
  });
});

/** The exit: fade (fast) and then fold. */
function durationOfExit(): number {
  return parseInt(tokens.motion.duration.fast.value, 10) + parseInt(tokens.motion.duration.fold.value, 10);
}

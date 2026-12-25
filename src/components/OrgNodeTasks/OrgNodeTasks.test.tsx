import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ORG_MAX_TASKS, OrgNodeTasks } from './OrgNodeTasks';
import type { OrgNodeTasksProps } from './OrgNodeTasks';
import { allTasks, sampleTasks, task } from './sample';
import { expectNoA11yViolations } from '../_internal/axe';
import { readSrc, rule } from '../../../test/css-helpers';

const view = (props: Partial<OrgNodeTasksProps> = {}) => (
  <div role="tree" aria-label="Org chart">
    <OrgNodeTasks ownerId="eng" level={4} tasks={sampleTasks(3)} {...props} />
  </div>
);
const items = () => screen.queryAllByRole('treeitem');
const openTips = (c: HTMLElement) => Array.from(c.querySelectorAll('[role="tooltip"]:not([hidden])')).map((t) => t.textContent);

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('OrgNodeTasks', () => {
  it.each([[0, 0], [1, 1], [3, 3], [4, 4], [12, 4]])('with %i tasks draws %i items', (count, drawn) => {
    const { container } = render(view({ tasks: sampleTasks(count), allTasks: allTasks(count, 'Sam') }));
    expect(ORG_MAX_TASKS).toBe(3);
    expect(items()).toHaveLength(drawn);
    expect(container.querySelectorAll('.ds-org-task--all')).toHaveLength(count > 3 ? 1 : 0);
    if (count === 0) expect(screen.queryByRole('group')).toBeNull();
    if (count > 3) expect(screen.getByRole('treeitem', { name: `Show all ${count} scheduled tasks of Sam` })).toHaveTextContent(`Show all ${count}`);
  });

  it('draws no "Show all" without allTasks', () => {
    render(view({ tasks: sampleTasks(5) }));
    expect(items()).toHaveLength(3);
  });

  it('draws the problem in place of when, as a status mark, and no second line without either', () => {
    const { container } = render(
      view({ tasks: [task('a', 'Summary', { problem: { tone: 'failed', label: 'Failed' } }), task('b', 'Check', { problem: { tone: 'action', label: 'Check this' } }), task('c', 'Bare', { when: undefined })] }),
    );
    const [a, b, c] = items();
    expect(a!.querySelector('.ds-status-mark--failed')).toHaveTextContent('Failed');
    expect(a).not.toHaveTextContent('Tomorrow');
    expect(b!.querySelector('.ds-status-mark--action')).toHaveTextContent('Check this');
    expect(c!.querySelector('.ds-org-task__line')).toBeNull();
    expect(container.querySelectorAll('.ds-org-task__clock svg')).toHaveLength(3);
  });

  it('names each item with its ariaLabel and opens it', async () => {
    const onOpen = vi.fn();
    render(view({ tasks: [task('a', 'Summary', { ariaLabel: 'Summary, every day, Next: tomorrow', onOpen })] }));
    await userEvent.click(screen.getByRole('treeitem', { name: 'Summary, every day, Next: tomorrow' }));
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it('shows the given tooltip, else the full name only while it is cut', () => {
    vi.useFakeTimers();
    const hover = (el: Element) => {
      fireEvent.mouseOver(el, { relatedTarget: document.body });
      act(() => void vi.advanceTimersByTime(1000));
    };
    const plain = render(view({ tasks: [task('a', 'Summary')] }));
    hover(items()[0]!);
    expect(openTips(plain.container)).toEqual([]);
    plain.unmount();
    const given = render(view({ tasks: [task('a', 'Summary', { tooltip: 'Summary. Every day.' })] }));
    hover(items()[0]!);
    expect(openTips(given.container)).toEqual(['Summary. Every day.']);
    given.unmount();
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100);
    const cut = render(view({ tasks: [task('a', 'A very long name')] }));
    hover(items()[0]!);
    expect(openTips(cut.container)).toEqual(['A very long name']);
  });

  it('does not fade the tasks there at mount; fades in new ones and fades out removed ones in place, inert and uncounted', () => {
    vi.useFakeTimers();
    const [a, b, c] = sampleTasks(3);
    const { container, rerender } = render(view({ tasks: [a!, b!] }));
    expect(container.querySelector('.is-new, .is-leaving')).toBeNull();
    rerender(view({ tasks: [a!, c!] }));
    const keys = () => Array.from(container.querySelectorAll<HTMLElement>('[data-task-key]')).map((e) => e.dataset.taskKey);
    expect(keys()).toEqual(['eng-1', 'eng-2', 'eng-3']);
    const gone = container.querySelector('[data-task-key="eng-2"]')!;
    expect(gone).toHaveClass('is-leaving');
    expect(gone).toHaveAttribute('inert');
    expect(gone).not.toHaveAttribute('aria-posinset');
    expect(container.querySelector('[data-task-key="eng-3"]')).toHaveClass('is-new');
    expect(container.querySelector('[data-task-key="eng-3"]')).toHaveAttribute('aria-posinset', '2');
    expect(container.querySelector('[data-task-key="eng-3"]')).toHaveAttribute('aria-setsize', '2');
    act(() => void vi.advanceTimersByTime(1000));
    expect(keys()).toEqual(['eng-1', 'eng-3']);
    expect(container.querySelector('.is-new')).toBeNull();
  });

  it('fades out the last task and then draws nothing', () => {
    vi.useFakeTimers();
    const { rerender } = render(view({ tasks: sampleTasks(1) }));
    rerender(view({ tasks: [] }));
    expect(screen.getByRole('group', { hidden: true })).toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(1000));
    expect(screen.queryByRole('group', { hidden: true })).toBeNull();
  });

  it('changes at once under reduced motion', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} }));
    const [a, b] = sampleTasks(2);
    const { container, rerender } = render(view({ tasks: [a!] }));
    rerender(view({ tasks: [b!] }));
    expect(container.querySelectorAll('[data-task-key]')).toHaveLength(1);
    expect(container.querySelector('.is-new, .is-leaving')).toBeNull();
  });

  it('moves no height, centres the clock on the first line and keeps the ring inside', () => {
    const css = readSrc('components/OrgNodeTasks/OrgNodeTasks.css');
    expect(css).not.toMatch(/transition:[^;]*height/);
    expect(rule(css, '.ds-org-task__clock')).toContain('grid-row: 1');
    expect(rule(css, '.ds-org-task__line')).not.toMatch(/nowrap|ellipsis/);
    expect(css).toContain('outline-offset: var(--focus-offset-inset)');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(view({ tasks: sampleTasks(5), allTasks: allTasks(5, 'Sam') }));
    await expectNoA11yViolations(container);
  });
});

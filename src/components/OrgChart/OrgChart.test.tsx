import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OrgChart, OrgChartNode, orgChipFit, orgColumns, orgRows } from './OrgChart';
import type { OrgNodeData } from './OrgChart';
import { ceo, cos, departments, legend } from './sample';
import { expectNoA11yViolations } from '../_internal/axe';

const chart = (props = {}) => (
  <OrgChart
    label="Org chart"
    ceo={ceo}
    cos={cos}
    departments={departments}
    columns={2}
    backLabel="Back to chat"
    emptyTitle="No departments yet"
    emptyText="Robin does the work for now."
    helpersLabel="Helpers"
    menuButtonLabel={(n) => `More about ${n}`}
    menuLabel={(n) => `Actions for ${n}`}
    legend={legend}
    {...props}
  />
);

describe('OrgChart layout maths', () => {
  it('computes columns from the canvas width', () => {
    expect(orgColumns(960 - 300)).toBe(2);
    expect(orgColumns(100)).toBe(1);
  });
  it('balances rows', () => {
    expect(orgRows([1, 2, 3, 4, 5, 6, 7], 4).map((r) => r.length)).toEqual([4, 3]);
    expect(orgRows([], 3)).toEqual([]);
  });
});

describe('OrgChart', () => {
  it('is a labelled tree of tree items with levels', () => {
    render(chart());
    expect(screen.getByRole('tree', { name: 'Org chart' })).toBeInTheDocument();
    const items = screen.getAllByRole('treeitem');
    expect(items).toHaveLength(6);
    expect(items[0]!).toHaveAttribute('aria-level', '1');
    expect(items[1]!).toHaveAttribute('aria-level', '2');
    expect(items[2]!).toHaveAttribute('aria-level', '3');
    expect(items[2]!).toHaveAttribute('aria-setsize', '4');
  });

  it('has one tab stop, on the chief of staff, and moves with arrow keys', async () => {
    const user = userEvent.setup();
    render(chart());
    const items = screen.getAllByRole('treeitem');
    expect(items.filter((i) => i.tabIndex === 0)).toHaveLength(1);
    items[1]!.focus();
    await user.keyboard('{ArrowDown}');
    expect(items[2]!).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(items[3]!).toHaveFocus();
    await user.keyboard('{Home}');
    expect(items[0]!).toHaveFocus();
    await user.keyboard('{End}');
    expect(items[5]!).toHaveFocus();
  });

  it('activates on Enter, but not an inert node', async () => {
    const onActivate = vi.fn();
    const user = userEvent.setup();
    render(chart({ onActivate }));
    const items = screen.getAllByRole('treeitem');
    items[2]!.focus();
    await user.keyboard('{Enter}');
    expect(onActivate).toHaveBeenCalledTimes(1);
    items[4]!.focus();
    await user.keyboard('{Enter}');
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it('names a node with its status and helpers', () => {
    render(chart());
    expect(screen.getByRole('treeitem', { name: /Sam, Engineering, Opus, Working\. Helpers: sam-reader/ })).toBeInTheDocument();
  });

  it('shows the error banner and no tree', () => {
    render(chart({ state: 'error', error: { title: 'Could not read org.yaml.', reason: 'Line 4: bad indent', actionLabel: 'Ask Robin to fix it' } }));
    expect(screen.getByRole('alert')).toHaveTextContent('Line 4: bad indent');
    expect(screen.queryByRole('tree')).not.toBeInTheDocument();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(chart({ skillsSwitchLabel: 'Show skills', showSkills: true }));
    await expectNoA11yViolations(container);
  });
});

describe('orgChipFit', () => {
  const base = { available: 200, modelWidth: 40, moreWidth: 28, gap: 4 };
  it('keeps two chips when both stay at least 48 px wide', () => {
    expect(orgChipFit({ ...base, naturals: [60, 60], total: 2 })).toBe(2);
    expect(orgChipFit({ ...base, naturals: [100, 100], total: 3 })).toBe(2);
  });
  it('folds the second chip when sharing the row would push either under 48 px', () => {
    // 200 - 40 - 4 (model) - 28 - 4 (+N) - 4 (between chips) = 120; 20 + 400 shrinks the small chip to 5.7 px.
    expect(orgChipFit({ ...base, naturals: [20, 400], total: 3 })).toBe(1);
    expect(orgChipFit({ ...base, available: 150, naturals: [100, 100], total: 3 })).toBe(1);
  });
  it('always shows one chip, and none when there are no workers', () => {
    expect(orgChipFit({ ...base, available: 10, naturals: [100, 100], total: 2 })).toBe(1);
    expect(orgChipFit({ ...base, naturals: [], total: 0 })).toBe(0);
  });
});

describe('OrgChartNode worker chips', () => {
  const names = ['alpha-reader', 'beta-worker', 'gamma-checker', 'delta-writer'];
  const node = (list: string[], maxChips?: number): OrgNodeData => ({
    id: 'n',
    kind: 'department',
    name: 'Sam',
    workers: { model: 'Sonnet', names: list, maxChips },
  });
  const renderNode = (n: OrgNodeData) =>
    render(<OrgChartNode node={n} level={3} helpersLabel="Helpers" menuButtonLabel="More" menuLabel="Actions" />);
  const chips = (c: HTMLElement) => Array.from(c.querySelectorAll<HTMLElement>('.ds-org-node__chip'));

  afterEach(() => vi.restoreAllMocks());

  /** jsdom has no layout: give the worker row a width and each chip a natural width. */
  function mockLayout(row: number, natural: number) {
    const cls = (el: HTMLElement, name: string) => el.classList.contains(name);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return cls(this, 'ds-org-node__workers') ? row : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return cls(this, 'ds-org-node__chip-text') ? natural : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      if (cls(this, 'ds-org-node__chip-text')) return natural;
      if (cls(this, 'ds-org-node__chip')) return natural + 16;
      if (cls(this, 'ds-org-node__worker-model')) return 40;
      if (cls(this, 'ds-org-node__more')) return 28;
      return 0;
    });
  }

  it('shows at most two chips and folds the rest into +N', () => {
    const { container } = renderNode(node(names));
    expect(chips(container)).toHaveLength(2);
    expect(container.querySelector('.ds-org-node__more')).toHaveTextContent('+2');
    expect(chips(renderNode(node(names, 5)).container)).toHaveLength(2);
  });

  it('gives every chip the full worker name as accessible name and tooltip', () => {
    const { container } = renderNode(node(names));
    const [first, second] = chips(container);
    expect(within(first!).getByText('alpha-reader')).toBeInTheDocument();
    expect(first).toHaveAttribute('title', 'alpha-reader');
    expect(second).toHaveAttribute('title', 'beta-worker');
    expect(first).toHaveTextContent('alpha-reader');
  });

  it('names the hidden workers on +N, in label and tooltip', () => {
    renderNode(node(names));
    const more = screen.getByRole('group', { name: '+2 more: gamma-checker, delta-writer' });
    expect(more).toHaveAttribute('title', 'gamma-checker, delta-writer');
    expect(more).toHaveTextContent('+2');
  });

  it('folds the second chip into +N when two chips would not fit', () => {
    mockLayout(150, 200); // jsdom has no gap: 150 - 40 (model) = 110 for two 216 px chips: 55 each, both stay above 48
    const { container, unmount } = renderNode(node(['alpha-reader', 'beta-worker']));
    expect(chips(container)).toHaveLength(2);
    unmount();
    mockLayout(130, 200); // 130 - 40 = 90: 45 each, under 48
    const folded = renderNode(node(['alpha-reader', 'beta-worker']));
    expect(chips(folded.container)).toHaveLength(1);
    expect(screen.getByRole('group', { name: '+1 more: beta-worker' })).toHaveTextContent('+1');
  });
});

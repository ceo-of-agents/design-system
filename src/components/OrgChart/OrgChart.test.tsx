import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OrgChart, orgColumns, orgRows } from './OrgChart';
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

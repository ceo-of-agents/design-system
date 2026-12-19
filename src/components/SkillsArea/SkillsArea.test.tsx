import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SkillsArea } from './SkillsArea';
import type { SkillsAreaProps } from './SkillsArea';

const base: SkillsAreaProps = {
  label: 'Skills',
  title: 'Skills',
  backLabel: 'Back to app',
  onBack: () => undefined,
  accountLine: 'Personal area: your Claude account sam@example.com',
  searchLabel: 'Search skills',
  addLabel: 'Add skill',
  addMenuLabel: 'Add a skill',
  addItems: [{ id: 'folder', label: 'Import from a folder…' }],
  filtersLabel: 'Filters',
  filters: [
    { id: 'source', legend: 'Source', kind: 'checkbox', options: [{ id: 'personal', label: 'Personal area', count: 3 }] },
    { id: 'connected', legend: 'Connected', kind: 'radio', value: 'any', options: [{ id: 'any', label: 'Anywhere' }, { id: 'yes', label: 'Connected somewhere' }] },
  ],
  clearFiltersLabel: 'Clear filters',
  tabsLabel: 'Skills views',
  tabs: [{ id: 'yours', label: 'Your skills' }, { id: 'discover', label: 'Discover' }],
  tab: 'yours',
  onTabChange: () => undefined,
  countText: '3 skills',
  sortLabel: 'Sort by',
  sortOptions: [{ value: 'name', label: 'Name' }],
  sort: 'name',
};

describe('SkillsArea', () => {
  it('is a modal dialog with a filter aside, underline tabs and a polite count', () => {
    render(<SkillsArea {...base}><ul><li>row</li></ul></SkillsArea>);
    expect(screen.getByRole('dialog', { name: 'Skills' })).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('complementary', { name: 'Filters' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Source' })).toBeInTheDocument();
    expect(screen.getByRole('tablist', { name: 'Skills views' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('3 skills');
    expect(screen.getByRole('button', { name: 'Add skill' })).toHaveClass('ds-button--primary');
  });

  it('reports a filter change and opens the add menu', async () => {
    const onFilterChange = vi.fn();
    render(<SkillsArea {...base} onFilterChange={onFilterChange} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Personal area' }));
    expect(onFilterChange).toHaveBeenCalledWith('source', 'personal', true);
    await userEvent.click(screen.getByRole('button', { name: 'Add skill' }));
    expect(screen.getByRole('menuitem', { name: 'Import from a folder…' })).toBeInTheDocument();
  });

  it('shows the empty line with a clear action instead of the list', async () => {
    const onAction = vi.fn();
    render(<SkillsArea {...base} empty={{ text: 'No skill matches. Try other words or clear the filters.', actionLabel: 'Clear filters', onAction }} />);
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear filters' })[1]!);
    expect(onAction).toHaveBeenCalledOnce();
  });

  it('draws a filter option action outside the checkbox and can hide the sort', async () => {
    const onClick = vi.fn();
    const onFilterChange = vi.fn();
    const filters = [{ id: 'source', legend: 'Source', kind: 'checkbox' as const, options: [{ id: 'plugins', label: 'Plugins', action: { label: 'Open Plugins', icon: 'settings' as const, onClick } }] }];
    const { rerender } = render(<SkillsArea {...base} filters={filters} onFilterChange={onFilterChange} />);
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open Plugins' }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(onFilterChange).not.toHaveBeenCalled();
    rerender(<SkillsArea {...base} filters={filters} sortHidden />);
    expect(screen.queryByRole('combobox', { name: 'Sort by' })).toBeNull();
  });
});

describe('SkillsArea slots', () => {
  it('hides the filters, replaces the sort, forwards the search ref and shows a detail frame', () => {
    const ref = { current: null as HTMLInputElement | null };
    const { rerender } = render(<SkillsArea {...base} filtersHidden sortSlot={<span>Own sort</span>} searchRef={ref} />);
    expect(screen.queryByRole('complementary', { name: 'Filters' })).toBeNull();
    expect(screen.queryByRole('combobox', { name: 'Sort by' })).toBeNull();
    expect(screen.getByText('Own sort')).toBeInTheDocument();
    expect(ref.current).toBe(screen.getByRole('searchbox', { name: 'Search skills' }));
    rerender(<SkillsArea {...base} detail={<p>Detail</p>} />);
    expect(screen.getByText('Detail')).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).toBeNull();
  });

  it('draws a disclosure button before a parent option that reports its state', async () => {
    const onToggle = vi.fn();
    const filters = [{ id: 'c', legend: 'Connected in', kind: 'checkbox' as const, options: [{ id: 'acme', label: 'Acme', disclosure: { label: 'Roles in Acme', open: false, onToggle } }] }];
    render(<SkillsArea {...base} filters={filters} />);
    const button = screen.getByRole('button', { name: 'Roles in Acme' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(button);
    expect(onToggle).toHaveBeenCalledOnce();
  });
});

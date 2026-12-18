import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FileTree, TriStateTree } from './Tree';
import type { TriStateOrg } from './Tree';
import { expectNoA11yViolations } from '../_internal/axe';

const files = [
  { id: 'skill', name: 'SKILL.md', selected: true },
  { id: 'scripts', name: 'scripts', folder: true, open: true, children: [{ id: 'run', name: 'run.sh', script: true }] },
  { id: 'refs', name: 'references', folder: true, open: false, children: [{ id: 'a', name: 'a.md' }] },
];

describe('FileTree', () => {
  it('is a labelled tree with aria-expanded on folders and aria-selected on files', async () => {
    const onToggle = vi.fn();
    render(<FileTree label="Files" scriptLabel="Script" nodes={files} onToggle={onToggle} />);
    expect(screen.getByRole('tree', { name: 'Files' })).toBeInTheDocument();
    const items = screen.getAllByRole('treeitem');
    expect(items[0]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('treeitem', { name: /scripts/ })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('treeitem', { name: /references/ })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Script')).toBeInTheDocument();
    expect(screen.getAllByRole('group')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: /references/ }));
    expect(onToggle).toHaveBeenCalledWith('refs');
  });

  it('shows the name of a script row before its Chip, with the full name in the row name', () => {
    render(<FileTree label="Files" scriptLabel="Script" nodes={[{ id: 'run', name: 'run-report.sh', script: true }]} />);
    expect(screen.getAllByText('run-report.sh').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /run-report\.sh/ })).toHaveTextContent('Script');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<FileTree label="Files" nodes={files} />);
    await expectNoA11yViolations(container);
  });
});

const orgs: TriStateOrg[] = [
  { id: 'acme', name: 'Acme', checked: 'mixed', open: true, roles: [
    { id: 'r1', name: 'Research', checked: true, notes: [{ text: 'Connected' }] },
    { id: 'r2', name: 'Legal', checked: false, disabled: true, notes: [{ text: 'Needs tools', tone: 'warning' }] },
  ] },
  { id: 'old', name: 'Harbor Studio', checked: false, disabled: true, open: false, notes: [{ text: 'Closed org' }], roles: [{ id: 'x', name: 'Research', checked: false }] },
];

describe('TriStateTree', () => {
  const tree = (extra = {}) => <TriStateTree label="Orgs and roles" orgs={orgs} disclosureLabel={(n) => `Roles in ${n}`} {...extra} />;

  it('exposes aria-checked true, false and mixed, levels and disabled rows', () => {
    render(tree());
    expect(screen.getByRole('tree', { name: 'Orgs and roles' })).toHaveAttribute('aria-multiselectable', 'true');
    expect(screen.getByRole('treeitem', { name: /Acme/ })).toHaveAttribute('aria-checked', 'mixed');
    expect(screen.getByRole('treeitem', { name: /Research/ })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('treeitem', { name: /Research/ })).toHaveAttribute('aria-level', '2');
    expect(screen.getByRole('treeitem', { name: /Legal/ })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('treeitem', { name: /Harbor Studio/ })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Needs tools')).toBeInTheDocument();
  });

  it('gives every treeitem aria-level, aria-posinset and aria-setsize', () => {
    render(tree());
    const expected: [RegExp, string, string, string][] = [
      [/^Acme/, '1', '1', '2'],
      [/Research/, '2', '1', '2'],
      [/Legal/, '2', '2', '2'],
      [/Harbor Studio/, '1', '2', '2'],
    ];
    for (const [name, level, pos, size] of expected) {
      const item = screen.getByRole('treeitem', { name });
      expect(item).toHaveAttribute('aria-level', level);
      expect(item).toHaveAttribute('aria-posinset', pos);
      expect(item).toHaveAttribute('aria-setsize', size);
    }
  });

  it('has one tab stop and moves with the arrow keys; Space toggles and Left goes to the org', async () => {
    const onToggle = vi.fn();
    render(tree({ onToggle }));
    expect(screen.getAllByRole('treeitem').filter((el) => el.tabIndex === 0)).toHaveLength(1);
    screen.getByRole('treeitem', { name: /Acme/ }).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('treeitem', { name: /Research/ })).toHaveFocus();
    await userEvent.keyboard(' ');
    expect(onToggle).toHaveBeenCalledWith('r1', 'acme');
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('treeitem', { name: /Acme/ })).toHaveFocus();
  });

  it('does not toggle a disabled row, and the disclosure button opens without toggling', async () => {
    const onToggle = vi.fn();
    const onOpenChange = vi.fn();
    render(tree({ onToggle, onOpenChange }));
    await userEvent.click(screen.getByRole('treeitem', { name: /Harbor Studio/ }));
    expect(onToggle).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Roles in Harbor Studio' }));
    expect(onOpenChange).toHaveBeenCalledWith('old', true);
    expect(onToggle).not.toHaveBeenCalled();
  });
});

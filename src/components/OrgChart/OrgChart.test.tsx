import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { OrgChart, OrgChartNode, orgChipFit, orgColumns, orgNodeName, orgRows, orgSkillCount } from './OrgChart';
import type { OrgNodeData } from './OrgChart';
import { icons } from '../Icon/icons';
import { processIcons } from '../ProcessLine/ProcessLine';
import { ceo, cos, cosWithSkills, departments, legend, twoRowDepartments, withActions } from './sample';
import { allTasks, sampleTasks } from '../OrgNodeTasks/sample';
import { readSrc, rule } from '../../../test/css-helpers';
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
  afterEach(() => void vi.useRealTimers());

  it('unmounted while a department leaves and another arrives, it leaves no timer behind', () => {
    vi.useFakeTimers();
    const { rerender, unmount } = render(chart({ departments: departments.slice(1) }));
    rerender(chart({ departments: departments.slice(0, -1) }));
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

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
    expect(screen.getByRole('treeitem', { name: /Sam, Engineering, Opus, Working, 4 skills\. Helpers: sam-reader/ })).toBeInTheDocument();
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
  const base = { available: 200, modelWidth: 40, moreWidth: 20, gap: 4 };
  it('keeps every helper that fits, with no fixed number', () => {
    expect(orgChipFit({ ...base, naturals: [16, 16, 16, 16], total: 4 })).toBe(4);
  });
  it('folds what does not fit, a named helper counting at least 48 px', () => {
    // 200 - 44 (model) = 156: seven icons need 136.
    expect(orgChipFit({ ...base, naturals: Array<number>(10).fill(16), total: 10 })).toBe(6);
    expect(orgChipFit({ ...base, available: 120, naturals: [16, 300, 300], total: 3 })).toBe(1);
  });
  it('always shows one helper, and none when there are none', () => {
    expect(orgChipFit({ ...base, available: 10, naturals: [16, 16], total: 2 })).toBe(1);
    expect(orgChipFit({ ...base, naturals: [], total: 0 })).toBe(0);
  });
});

describe('OrgChartNode helpers caption', () => {
  const names = ['sam-reader', 'sam-worker', 'designer', 'kai-worker'];
  const kinds = {
    'sam-reader': { kind: 'reader' as const, label: 'Reader' },
    'sam-worker': { kind: 'worker' as const, label: 'Worker' },
    'kai-worker': { kind: 'worker' as const, label: 'Worker' },
  };
  const node = (list = names, map: Record<string, (typeof kinds)[keyof typeof kinds]> = kinds): OrgNodeData => ({
    id: 'n',
    kind: 'department',
    name: 'Sam',
    workers: { model: 'Sonnet', names: list, kinds: map, descriptions: { 'sam-reader': 'Reads the code.' }, maxChips: 1 },
  });
  const renderNode = (n: OrgNodeData) => render(<OrgChartNode node={n} level={3} helpersLabel="Helpers" menuButtonLabel="More" menuLabel="Actions" />);
  const helpers = (c: HTMLElement) => Array.from(c.querySelectorAll<HTMLElement>('.ds-org-node__helper'));

  afterEach(() => vi.restoreAllMocks());

  it('draws the model and one icon per helper, with the name only for another kind, and no chip', () => {
    const { container } = renderNode(node());
    // The drawing inside each icon, as the DOM serializes it.
    const drawing = (kind: keyof typeof processIcons) => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.innerHTML = icons[processIcons[kind]];
      return svg.innerHTML;
    };
    expect(helpers(container).map((h) => h.querySelector('svg')!.innerHTML)).toEqual((['reader', 'worker', 'other', 'worker'] as const).map(drawing));
    expect(helpers(container).map((h) => h.textContent)).toEqual(['', '', 'designer', '']);
    expect(container.querySelectorAll('.ds-org-node__helper svg')).toHaveLength(4);
    expect(container.querySelector('.ds-chip')).toBeNull();
  });

  it('is hidden from assistive technology and leaves the node name as it was', () => {
    const { container } = renderNode(node());
    expect(container.querySelector('.ds-org-node__workers')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('treeitem')).toHaveAttribute('aria-label', 'Sam. Helpers: sam-reader, sam-worker, designer, kai-worker, Sonnet.');
  });

  it('has one tooltip for the row, one line per helper', () => {
    const { container } = renderNode(node());
    const tips = container.querySelectorAll('.ds-org-node__workers [role="tooltip"]');
    expect(tips).toHaveLength(1);
    expect(Array.from(tips[0]!.querySelectorAll('.ds-org-node__tip-line'), (l) => l.textContent)).toEqual(['Reader: Reads the code.', 'Worker', 'designer', 'Worker']);
  });

  it('writes "+n" for what does not fit', () => {
    // jsdom has no layout: give the row a width, and each helper and the model theirs.
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('ds-org-node__workers-row') ? 100 : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('ds-org-node__worker-model')) return 40;
      return this.classList.contains('ds-org-node__helper') ? 16 : 0;
    });
    const { container } = renderNode(node(['sam-worker', 'kai-worker', 'sam-reader', 'b-worker', 'designer'], { ...kinds, 'b-worker': kinds['sam-worker'] }));
    // 100 - 40 (model) - 20 ("+n") = 40 px for icons of 16.
    expect(helpers(container)).toHaveLength(2);
    expect(container.querySelector('.ds-org-node__more')).toHaveTextContent('+3');
  });
});

describe('OrgChart helpers legend', () => {
  const texts = () => Array.from(document.querySelectorAll('.ds-org-chart__legend li'), (l) => l.textContent);
  const helpersLegend = { text: 'Helpers line.', kinds: { worker: 'Worker line.', reader: 'Reader line.', other: 'Other line.', observer: 'Observer line.' } };

  it('lists only the kinds among the helpers, after the last item with a sample and before the tasks line', () => {
    const sam = { ...departments[0]!, workers: { names: ['sam-worker', 'designer'], kinds: { 'sam-worker': { kind: 'worker' as const, label: 'Worker' } } } };
    render(chart({ departments: [{ ...sam, tasks: sampleTasks(1, 'sam') }], helpersLegend, tasksLegend: 'Tasks line.' }));
    expect(texts()).toEqual([legend[0]!.text, 'Helpers line.', 'Worker line.', 'Other line.', 'Tasks line.', legend[1]!.text]);
    expect(document.querySelectorAll('.ds-org-chart__legend svg.ds-icon--16')).toHaveLength(2);
  });

  it('names the kinds of the chief of staff and of the helpers folded into "+n"', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('ds-org-node__workers-row') ? 30 : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('ds-org-node__helper') ? 16 : 0;
    });
    const sam = { ...departments[0]!, workers: { names: ['sam-worker', 'sam-reader'], kinds: { 'sam-worker': { kind: 'worker' as const, label: 'Worker' }, 'sam-reader': { kind: 'reader' as const, label: 'Reader' } } } };
    const chief = { ...cos, workers: { names: ['watcher'], kinds: { watcher: { kind: 'observer' as const, label: 'Observer' } } } };
    const { container } = render(chart({ cos: chief, departments: [sam], helpersLegend }));
    expect(container.querySelector('.ds-org-node__more')).toHaveTextContent('+1');
    expect(texts()).toEqual([legend[0]!.text, 'Helpers line.', 'Worker line.', 'Reader line.', 'Observer line.', legend[1]!.text]);
  });

  it('keeps the line about helpers when there is no helper', () => {
    render(chart({ departments: [], helpersLegend }));
    expect(texts()).toEqual([legend[0]!.text, 'Helpers line.', legend[1]!.text]);
  });
});

describe('OrgChart skills layer (static)', () => {
  const pillsFor = (extra = {}) => {
    const deps: OrgNodeData[] = [
      { ...departments[0]!, skills: { countLabel: '3 skills', ariaLabel: '3 skills for Sam. Open skills.', moreLabel: '+2', pills: [
        { id: 'a', name: 'code-review', markers: [{ kind: 'needs-check', label: 'Needs a check' }, { kind: 'adapted', label: 'Adapted by this org' }], usedByCosLabel: 'Used by Robin' },
        { id: 'b', name: 'release', plugin: 'ship', markers: [{ kind: 'changed', label: 'The original changed' }, { kind: 'needs-tools', label: 'Needs tools or plugin files' }] },
      ] } },
      departments[1]!,
    ];
    return chart({ departments: deps, skillsSwitchLabel: 'Show skills', showSkills: true, moreSkillsLabel: '+4 more skills', ...extra });
  };

  it('draws pills with marker words as description, no badge, and the dashed "+n" pills', () => {
    const { container } = render(pillsFor());
    const pill = screen.getByRole('button', { name: /code-review/ });
    expect(pill).toHaveAttribute('aria-description', 'Needs a check. Adapted by this org. Used by Robin');
    expect(pill.querySelector('.ds-org-pill__badge, .ds-avatar')).toBeNull();
    expect(container.querySelector('.ds-org-pill__marker--needs-tools svg')).not.toBeNull();
    expect(container.querySelector('.ds-org-pill__marker--changed .ds-org-pill__dot')).not.toBeNull();
    const more = Array.from(container.querySelectorAll('.ds-org-pill--more')).map((e) => e.textContent);
    expect(more).toEqual(['+2', '+4 more skills']);
  });

  it('draws no count button: the count is only part of the node name', () => {
    const deps: OrgNodeData[] = [{ ...departments[0]!, skills: { countLabel: '3 skills', ariaLabel: '3 skills for Sam. Open skills.', marker: 'needs-check', onOpen: () => {} } }];
    const { container } = render(chart({ departments: deps }));
    expect(screen.queryByRole('button', { name: /3 skills/ })).toBeNull();
    expect(screen.queryByText('3 skills')).toBeNull();
    expect(container.querySelector('.ds-org-node .ds-org-pill__marker')).toBeNull();
    expect(screen.getByRole('treeitem', { name: /3 skills/ })).toBeInTheDocument();
  });

  it('gives every sample department a count label ("No skills" when none)', () => {
    for (const d of departments) expect(d.skills?.countLabel).toBeTruthy();
  });

  it('lights a department and its pills and dims the rest with classes, not opacity', () => {
    const { container } = render(pillsFor({ highlight: { nodeId: 'eng' } }));
    expect(container.querySelector('[data-node-id="eng"]')).toHaveClass('is-lit');
    expect(container.querySelector('[data-node-id="des"]')).toHaveClass('is-dimmed');
    expect(container.querySelector('[data-node-id="cos"]')).toHaveClass('is-dimmed');
    expect(container.querySelectorAll('.ds-org-pill.is-lit')).toHaveLength(2);
    expect(container.querySelector('.ds-org-pill--more')).not.toHaveClass('is-dimmed');
  });

  it('draws no line to the helpers, and every skill link at rest, dashed 1 px and hidden from assistive tech; the lit set goes stronger', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const w = this.classList.contains('ds-org-chart__stage') ? 800 : 100;
      return { left: 0, top: 0, right: w, bottom: 40, width: w, height: 40, x: 0, y: 0, toJSON: () => ({}) };
    });
    const rest = render(pillsFor());
    const svg = rest.container.querySelector('.ds-org-chart__links')!;
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg.querySelectorAll('path:not(.ds-org-chart__link--skill)')).toHaveLength(0);
    const links = svg.querySelectorAll('.ds-org-chart__link--skill');
    expect(links).toHaveLength(4); // code-review, release and Sam's "+2" pill, each to Sam, and code-review to the chief of staff too
    links.forEach((l) => expect(l).toHaveAttribute('stroke-dasharray', '4 3'));
    expect(svg.querySelectorAll('.ds-org-chart__link--skill.is-lit')).toHaveLength(0);
    rest.unmount();
    const lit = render(pillsFor({ highlight: { nodeId: 'eng' } }));
    expect(lit.container.querySelectorAll('.ds-org-chart__link--skill')).toHaveLength(4);
    expect(lit.container.querySelectorAll('.ds-org-chart__link--skill.is-lit')).toHaveLength(2); // Sam's two pills
    expect(lit.container.querySelector('.ds-org-chart__link.is-dimmed')).toBeNull();
    vi.restoreAllMocks();
  });

  it('shows the looks file note as a status banner', () => {
    render(chart({ looksNote: { tone: 'warning', text: 'The look of Sam has a problem.', actionLabel: 'Ask Robin to fix' } }));
    expect(screen.getByText('The look of Sam has a problem.').closest('[role="status"]')).toHaveClass('ds-banner--warning');
    expect(screen.getByRole('button', { name: 'Ask Robin to fix' })).toBeInTheDocument();
  });

  it('draws the transfer icon on a waiting handoff', () => {
    const { container } = render(chart());
    expect(container.querySelector('.ds-org-node__status-line svg')).not.toBeNull();
  });
});

describe('OrgChart skills layer (several rows of departments)', () => {
  const rowsChart = (props = {}) =>
    chart({ cos: cosWithSkills, departments: twoRowDepartments, columns: 3, skillsSwitchLabel: 'Show skills', showSkills: true, moreSkillsLabel: '+4 more skills', ...props });
  // jsdom has no layout: every box is 100 x 40 at the origin, the stage is 800 wide.
  const flatBoxes = () =>
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const w = this.classList.contains('ds-org-chart__stage') ? 800 : 100;
      return { left: 0, top: 0, right: w, bottom: 40, width: w, height: 40, x: 0, y: 0, toJSON: () => ({}) };
    });
  const skillLinks = (c: HTMLElement) => c.querySelectorAll('.ds-org-chart__link--skill');
  const litLinks = (c: HTMLElement) => Array.from(c.querySelectorAll('.ds-org-chart__link--skill.is-lit')).map((l) => `${l.getAttribute('data-link-pill')}>${l.getAttribute('data-link-user')}`);

  afterEach(() => vi.restoreAllMocks());

  it('has one spacer per row of departments and a trunk through all but the last', () => {
    const { container } = render(rowsChart());
    expect(container.querySelectorAll('[data-band-space]')).toHaveLength(2);
    expect(container.querySelectorAll('.ds-org-chart__band-space.has-trunk')).toHaveLength(1);
    expect(container.querySelector('[data-band]')).toBeNull();
  });

  it('draws every skill once: no copy per row and no chief of staff badge', () => {
    const { container } = render(rowsChart());
    const ids = Array.from(container.querySelectorAll('[data-pill-id]')).map((p) => p.getAttribute('data-pill-id'));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(9); // the "+n" pills are not buttons while onMoreSkillsOpen is unset
    expect(ids.filter((id) => id!.includes('review'))).toEqual(['eng-review']);
    expect(container.querySelector('.ds-org-pill__badge')).toBeNull();
  });

  it('counts distinct skills', () => {
    expect(orgSkillCount([cosWithSkills, ...twoRowDepartments])).toBe(9);
  });

  it('draws the links of every skill at rest, none from a "more skills" pill', () => {
    flatBoxes();
    const { container } = render(rowsChart());
    // review to Sam, Lee and Max; release to Sam; brand to Lee; budget and invoice to Kai; runbook to Max; reply and "+1" to Eli;
    // the chief of staff's two own skills to the chief of staff, and review (shared with it) to the chief of staff too.
    expect(skillLinks(container)).toHaveLength(13);
    expect(container.querySelectorAll('[data-link-user="cos"]')).toHaveLength(3);
    expect(container.querySelectorAll('[data-link-pill="more-skills"]')).toHaveLength(0);
    expect(skillLinks(container)[0]).toHaveAttribute('stroke-dasharray', '4 3');
    expect(litLinks(container)).toEqual([]);
  });

  it('lights the links of a hovered pill, all its users, and keeps the others at rest', async () => {
    flatBoxes();
    const user = userEvent.setup();
    const { container } = render(rowsChart());
    await user.hover(screen.getByRole('button', { name: /code-review/ }));
    expect(litLinks(container).sort()).toEqual(['eng-review>cos', 'eng-review>des', 'eng-review>eng', 'eng-review>ops']);
    expect(skillLinks(container)).toHaveLength(13);
    await user.unhover(screen.getByRole('button', { name: /code-review/ }));
    expect(litLinks(container)).toEqual([]);
  });

  it('lights the links of a hovered or focused node: its own pills only', async () => {
    flatBoxes();
    const user = userEvent.setup();
    const { container } = render(rowsChart());
    await user.hover(container.querySelector('[data-node-id="ops"]')!);
    expect(litLinks(container).sort()).toEqual(['eng-review>ops', 'ops-runbook>ops']);
    await user.unhover(container.querySelector('[data-node-id="ops"]')!);
    expect(litLinks(container)).toEqual([]);
    await act(async () => container.querySelector<HTMLElement>('[data-node-id="des"]')!.focus());
    expect(litLinks(container).sort()).toEqual(['des-brand>des', 'eng-review>des']);
  });

  it('lights every role that uses a hovered skill, the chief of staff included', async () => {
    const user = userEvent.setup();
    const { container } = render(rowsChart());
    await user.hover(screen.getByRole('button', { name: /code-review/ }));
    ['eng', 'des', 'ops', 'cos'].forEach((id) => expect(container.querySelector(`[data-node-id="${id}"]`)).toHaveClass('is-lit'));
    expect(container.querySelector('[data-node-id="fin"]')).not.toHaveClass('is-lit');
    expect(container.querySelector('[data-node-id="fin"]')).not.toHaveClass('is-dimmed');
  });

  it('lights on keyboard focus too, and lists every role in the tooltip', async () => {
    const user = userEvent.setup();
    const { container } = render(rowsChart());
    await act(async () => screen.getByRole('button', { name: /code-review/ }).focus());
    expect(container.querySelector('[data-node-id="ops"]')).toHaveClass('is-lit');
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Used by Sam, Lee, Max and Robin');
    await user.tab();
  });

  it('keeps the link style in CSS: 1 px dashed at rest, secondary text and the lit width on a lit link, no fade-in', () => {
    const css = readFileSync(resolve(__dirname, 'OrgChart.css'), 'utf8');
    expect(css).toMatch(/\.ds-org-chart__link \{[^}]*stroke: var\(--color-border-control\);[^}]*stroke-width: var\(--border-width-hairline\)/);
    expect(css).toMatch(/\.ds-org-chart__link--skill\.is-lit \{\s*stroke: var\(--color-text-secondary\);\s*stroke-width: var\(--border-width-link-lit\)/);
    expect(css).not.toMatch(/ds-org-link-in/);
  });

  it('makes the legend a footer row: margin-top auto, separator line, wrapping with token gaps', () => {
    const css = readFileSync(resolve(__dirname, 'OrgChart.css'), 'utf8');
    const legendRule = css.match(/\.ds-org-chart__legend \{([^}]*)\}/)![1]!;
    expect(legendRule).toMatch(/flex-direction: row/);
    expect(legendRule).toMatch(/flex-wrap: wrap/);
    expect(legendRule).toMatch(/column-gap: var\(--space-16\)/);
    expect(legendRule).toMatch(/row-gap: var\(--space-8\)/);
    expect(legendRule).toMatch(/margin-top: auto/);
    expect(legendRule).toMatch(/padding-top: var\(--space-12\)/);
    expect(legendRule).toMatch(/border-top: var\(--border-width-hairline\) solid var\(--color-border-separator\)/);
    expect(legendRule).not.toMatch(/sticky/);
    expect(css).toMatch(/\.ds-org-chart__stage \{[^}]*flex: 1 1 auto/);
  });

  describe('keyboard', () => {
    // jsdom has no layout: five pills per row, 100 px apart, rows 100 px apart (reading order is the screen order).
    function mockPillBoxes() {
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
        const all = Array.from(document.querySelectorAll('[data-pill-id]'));
        const at = all.indexOf(this);
        const isPill = at >= 0;
        const left = isPill ? (at % 5) * 100 : 0;
        const top = isPill ? Math.floor(at / 5) * 100 : 0;
        const w = isPill ? 90 : 800;
        return { left, top, right: left + w, bottom: top + 24, width: w, height: 24, x: left, y: top, toJSON: () => ({}) };
      });
    }

    it('is one group with one tab stop; Left and Right read in screen order', async () => {
      const user = userEvent.setup();
      const { container } = render(rowsChart());
      const pills = Array.from(container.querySelectorAll<HTMLElement>('[data-pill-id]'));
      expect(container.querySelectorAll('.ds-org-chart__pills[role="group"]')).toHaveLength(1);
      expect(pills.filter((p) => p.tabIndex === 0)).toHaveLength(1);
      pills[4]!.focus();
      await user.keyboard('{ArrowRight}');
      expect(pills[5]!).toHaveFocus();
      expect(pills.filter((p) => p.tabIndex === 0)).toEqual([pills[5]!]);
      await user.keyboard('{ArrowLeft}');
      expect(pills[4]!).toHaveFocus();
      await user.keyboard('{Home}');
      expect(pills[0]!).toHaveFocus();
      await user.keyboard('{End}');
      expect(pills[8]!).toHaveFocus();
    });

    it('moves Up and Down between pill rows, to the nearest in x', async () => {
      mockPillBoxes();
      const user = userEvent.setup();
      const { container } = render(rowsChart());
      const pills = Array.from(container.querySelectorAll<HTMLElement>('[data-pill-id]'));
      pills[4]!.focus(); // x 400, first row
      await user.keyboard('{ArrowDown}');
      expect(pills[8]!).toHaveFocus(); // the second row has four pills: the nearest to x 400 is the last, x 300
      await user.keyboard('{ArrowDown}');
      expect(pills[8]!).toHaveFocus(); // no row below
      await user.keyboard('{ArrowUp}');
      expect(pills[3]!).toHaveFocus(); // x 300 in the first row
    });
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(rowsChart());
    await expectNoA11yViolations(container);
  });
});

describe('OrgChart motion', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('pops a node that is added after the first paint, and not the nodes that were there', () => {
    const { rerender, container } = render(chart());
    expect(container.querySelector('.ds-org-node.ds-pop')).toBeNull();
    rerender(chart({ departments: [...departments, { ...departments[0]!, id: 'new-dept', name: 'Newcomer' }] }));
    const popped = container.querySelectorAll('.ds-org-node.ds-pop');
    expect(popped).toHaveLength(1);
    expect(popped[0]).toHaveAttribute('data-node-id', 'new-dept');
    expect(container.querySelector('.ds-org-chart__cell.is-new')).not.toBeNull();
  });

  it('keeps a removed node for its exit, inert, and then drops it', () => {
    vi.useFakeTimers();
    const { rerender, container } = render(chart());
    rerender(chart({ departments: departments.slice(1) }));
    const gone = container.querySelector(`[data-node-id="${departments[0]!.id}"]`);
    expect(gone).toHaveClass('is-leaving');
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(container.querySelector(`[data-node-id="${departments[0]!.id}"]`)).toBeNull();
    vi.useRealTimers();
  });

  it('draws no edge animation and no exit under reduced motion', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} }));
    const { rerender, container } = render(chart());
    rerender(chart({ departments: [...departments.slice(1), { ...departments[0]!, id: 'new-dept', name: 'Newcomer' }] }));
    expect(container.querySelector('.ds-org-chart__cell.is-new')).toBeNull();
    expect(container.querySelector('.is-leaving')).toBeNull();
  });
});

describe('OrgChart optional hooks (#42)', () => {
  const skilled = (extra = {}) => {
    const deps: OrgNodeData[] = [
      { ...departments[0]!, skills: { countLabel: '2 skills', moreLabel: '+2', pills: [{ id: 'a', name: 'code-review' }, { id: 'b', name: 'release' }] } },
      departments[1]!,
    ];
    return chart({ departments: deps, skillsSwitchLabel: 'Show skills', showSkills: true, moreSkillsLabel: '+4 more skills', ...extra });
  };

  it('opens a pill with Enter and Space and passes the pill and its role', async () => {
    const onSkillOpen = vi.fn();
    render(skilled({ onSkillOpen }));
    const pill = screen.getByRole('button', { name: /code-review/ });
    pill.focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onSkillOpen).toHaveBeenCalledTimes(2);
    expect(onSkillOpen.mock.calls[0]![0]).toMatchObject({ id: 'a' });
    expect(onSkillOpen.mock.calls[0]![1]).toMatchObject({ id: departments[0]!.id });
  });

  it('opens the pill menu "Actions for {skill}" on right click, the Menu key and Shift+F10', async () => {
    const onSkillMenu = vi.fn();
    const { container } = render(skilled({ onSkillMenu }));
    const pill = screen.getByRole('button', { name: /code-review/ });
    await userEvent.pointer({ keys: '[MouseRight]', target: pill });
    const menu = await screen.findByRole('menu', { name: 'Actions for code-review' });
    const owner = departments[0]!.name;
    expect(within(menu).getAllByRole('menuitem').map((e) => e.textContent)).toEqual(['Open', `Open ${owner}'s skills`, 'Check first']);
    await expectNoA11yViolations(container);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    expect(pill).toHaveFocus();
    await userEvent.keyboard('{ContextMenu}');
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    expect(onSkillMenu).not.toHaveBeenCalled();
  });

  it('calls onSkillMenu with the action, the pill and its role', async () => {
    const onSkillMenu = vi.fn();
    render(skilled({ onSkillMenu }));
    const pill = screen.getByRole('button', { name: /code-review/ });
    for (const [label, action] of [['Open', 'open'], [`Open ${departments[0]!.name}'s skills`, 'open-role-skills'], ['Check first', 'check-first']] as const) {
      pill.focus();
      await userEvent.keyboard('{ContextMenu}');
      await userEvent.click(await screen.findByRole('menuitem', { name: label }));
      expect(onSkillMenu).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'a' }), expect.objectContaining({ id: departments[0]!.id }), action);
      await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    }
    expect(onSkillMenu).toHaveBeenCalledTimes(3);
  });

  it('takes the menu texts from skillMenuLabels and opens no menu while onSkillMenu is unset', async () => {
    const { unmount } = render(skilled({ onSkillMenu: vi.fn(), skillMenuLabels: { menu: (n: string) => `Azioni per ${n}`, open: 'Apri', checkFirst: 'Controlla prima' } }));
    screen.getByRole('button', { name: /code-review/ }).focus();
    await userEvent.keyboard('{ContextMenu}');
    const menu = await screen.findByRole('menu', { name: 'Azioni per code-review' });
    expect(within(menu).getByRole('menuitem', { name: 'Apri' })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: 'Controlla prima' })).toBeInTheDocument();
    unmount();
    render(skilled());
    screen.getByRole('button', { name: /code-review/ }).focus();
    await userEvent.keyboard('{ContextMenu}');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('makes the "+n" pills buttons in the pill group while onMoreSkillsOpen is set', async () => {
    const onMoreSkillsOpen = vi.fn();
    const { container } = render(skilled({ onMoreSkillsOpen }));
    await userEvent.click(screen.getByRole('button', { name: '+2' }));
    expect(onMoreSkillsOpen).toHaveBeenLastCalledWith(expect.objectContaining({ id: departments[0]!.id }));
    await userEvent.click(screen.getByRole('button', { name: '+4 more skills' }));
    expect(onMoreSkillsOpen).toHaveBeenLastCalledWith(null);
    expect(container.querySelectorAll('button.ds-org-pill--more')).toHaveLength(2);
    await expectNoA11yViolations(container);
  });

  it('keeps the "+n" pills plain text while onMoreSkillsOpen is unset', () => {
    const { container } = render(skilled());
    expect(container.querySelectorAll('button.ds-org-pill--more')).toHaveLength(0);
  });

  it('opens the node menu on right click and on the Menu key', async () => {
    const deps: OrgNodeData[] = [{ ...departments[0]!, menu: [{ id: 'rename', label: 'Rename', onSelect: () => undefined }] }, departments[1]!];
    render(chart({ departments: deps }));
    const node = screen.getByRole('treeitem', { name: new RegExp(`^${departments[0]!.name}`) });
    await userEvent.pointer({ keys: '[MouseRight]', target: node });
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    node.focus();
    await userEvent.keyboard('{ContextMenu}');
    expect(await screen.findByRole('menu')).toBeInTheDocument();
  });

  it('makes the node avatar a button that does not activate the node', async () => {
    const onAvatarClick = vi.fn();
    const onActivate = vi.fn();
    const deps: OrgNodeData[] = [{ ...departments[0]!, onAvatarClick, avatarLabel: 'Open the look' }, departments[1]!];
    render(chart({ departments: deps, onActivate }));
    await userEvent.click(screen.getByRole('button', { name: 'Open the look' }));
    expect(onAvatarClick).toHaveBeenCalledTimes(1);
    expect(onActivate).not.toHaveBeenCalled();
  });

  it('onSkillHighlight reports a pill on hover and focus, and null on leave', async () => {
    const onSkillHighlight = vi.fn();
    render(skilled({ onSkillHighlight }));
    const pill = screen.getByRole('button', { name: /code-review/ });
    await userEvent.hover(pill);
    expect(onSkillHighlight).toHaveBeenLastCalledWith(expect.objectContaining({ pill: expect.objectContaining({ id: 'a' }), owner: expect.objectContaining({ id: departments[0]!.id }) }));
    await userEvent.unhover(pill);
    expect(onSkillHighlight).toHaveBeenLastCalledWith(null);
  });

  it('lookProblem draws a warning line and joins the node name', () => {
    render(chart({ departments: [{ ...departments[0]!, lookProblem: 'The look could not be read' }, departments[1]!] }));
    expect(screen.getByText('The look could not be read')).toBeInTheDocument();
    expect(screen.getByRole('treeitem', { name: /The look could not be read/ })).toBeInTheDocument();
  });

  it('staleError as an object adds a fix action; a string stays plain', async () => {
    const onAction = vi.fn();
    const { rerender } = render(chart({ staleError: 'Could not read the file.' }));
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    rerender(chart({ staleError: { text: 'Could not read the file.', actionLabel: 'Try again', onAction } }));
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('ignores the deprecated cosBadgeOnSharedOnly: there is no chief of staff badge any more', () => {
    const cosSkilled: OrgNodeData = {
      ...cos,
      skills: { pills: [{ id: 'own', name: 'own-skill', usedByCosLabel: 'Used by Robin' }, { id: 'shared', name: 'shared-skill', usedByCosLabel: 'Used by Robin', alsoUsedBy: [departments[0]!.id] }] },
    };
    const { container } = render(chart({ cos: cosSkilled, skillsSwitchLabel: 'Show skills', showSkills: true, cosBadgeOnSharedOnly: true }));
    expect(container.querySelector('.ds-org-pill__badge')).toBeNull();
    expect(container.querySelector('[data-pill-id] .ds-avatar')).toBeNull();
    expect(container.querySelector('.ds-org-chart')).not.toHaveAttribute('cosbadgeonsharedonly');
  });
});

describe('OrgChart node name', () => {
  const everything: OrgNodeData = {
    id: 'eng',
    kind: 'department',
    name: 'Sam',
    role: 'Engineering',
    model: 'Opus',
    status: { kind: 'working', text: 'Working' },
    scheduled: { label: '2 scheduled' },
    lookProblem: 'The look could not be read',
    skills: { countLabel: '3 skills' },
    skillProblem: '1 skill needs a check',
    workers: { model: 'Sonnet', names: ['sam-reader', 'sam-worker'] },
  };

  it('is name, role, model, status, look problem, skill problem, scheduled, skill count, then the helpers', () => {
    expect(orgNodeName(everything, 'Helpers')).toBe('Sam, Engineering, Opus, Working, The look could not be read, 1 skill needs a check, 2 scheduled, 3 skills. Helpers: sam-reader, sam-worker, Sonnet.');
    expect(orgNodeName({ id: 'x', kind: 'department', name: 'Sam', skills: { pills: [] } }, 'Helpers')).toBe('Sam.');
  });

  // axe's label-content-name-mismatch rule needs a canvas, which jsdom lacks, so this compares the words itself.
  // Left out: the avatar (its initial is a picture) and the role icon buttons, with their tooltips (controls of their own).
  const words = (text: string) => ` ${(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join(' ')} `;
  const drawn = (el: Element) => {
    const copy = el.cloneNode(true) as Element;
    copy.querySelectorAll('.ds-avatar, .ds-role-actions, [role="tooltip"]').forEach((a) => a.remove());
    return words(copy.textContent ?? '');
  };

  it('has the drawn words, in one run, in the name of every node, and no description', () => {
    render(chart({ cos: { ...cosWithSkills, scheduled: everything.scheduled }, departments: [withActions(everything), ...twoRowDepartments.slice(1)] }));
    const nodes = screen.getAllByRole('treeitem');
    expect(drawn(screen.getByRole('treeitem', { name: /^Sam/ }))).toBe(words('Sam Engineering, Opus Working The look could not be read 1 skill needs a check'));
    for (const node of nodes) {
      expect(words(node.getAttribute('aria-label') ?? '')).toContain(drawn(node));
      expect(node).not.toHaveAttribute('aria-description');
    }
  });

  it('draws the skill problem after the look problem, and no scheduled line', () => {
    const { container } = render(chart({ departments: [everything] }));
    expect(screen.getByText('1 skill needs a check').closest('.ds-org-node__skill-problem')!.previousElementSibling).toHaveClass('ds-org-node__look-problem');
    expect(screen.queryByText('2 scheduled')).toBeNull();
    expect(container.querySelector('.ds-org-node__scheduled')).toBeNull();
  });

  it('wraps the skill problem, never cuts it, and centres the icon on the first line', () => {
    const css = readSrc('components/OrgChart/OrgChart.css');
    const text = rule(css, '.ds-org-node__skill-problem-text');
    expect(text).not.toMatch(/ellipsis|nowrap/);
    expect(rule(css, '.ds-org-node__skill-problem')).toContain('align-items: flex-start');
    expect(rule(css, '.ds-org-node__skill-problem-icon')).toContain('height: 1lh');
  });
});

describe('OrgChart role actions', () => {
  const roles = departments.map(withActions);
  const icons = (el: Element) => Array.from(el.querySelectorAll<HTMLElement>('.ds-role-actions button'));
  const node = (c: HTMLElement, id: string) => c.querySelector<HTMLElement>(`[data-node-id="${id}"]`)!;

  it('draws clock, skills, chat on the chief of staff and departments, never on the CEO, no chat on an inert node', () => {
    const { container } = render(chart({ ceo: withActions(ceo), cos: withActions(cos), departments: roles }));
    expect(icons(node(container, 'ceo'))).toHaveLength(0);
    expect(icons(node(container, 'cos')).map((b) => b.getAttribute('aria-label'))).toEqual(['Scheduled: Robin', 'Skills: Robin', 'Chat: Robin']);
    expect(icons(node(container, 'eng')).map((b) => b.getAttribute('aria-label'))).toEqual(['Scheduled: Sam', 'Skills: Sam', 'Chat: Sam']);
    expect(icons(node(container, 'leg')).map((b) => b.getAttribute('aria-label'))).toEqual(['Scheduled: Alex', 'Skills: Alex']);
    for (const b of icons(node(container, 'leg'))) expect(b).toHaveAttribute('aria-disabled', 'false');
    for (const b of icons(node(container, 'eng'))) expect(b).not.toHaveAttribute('aria-disabled');
  });

  it('pressing an icon never presses the node, inert or not, by click or keyboard', async () => {
    const user = userEvent.setup();
    const onActivate = vi.fn();
    const onClick = vi.fn();
    const inert = { ...roles[2]!, actions: { schedule: { label: 'Scheduled: Alex', onClick } } };
    render(chart({ departments: [{ ...roles[0]!, actions: { chat: { label: 'Chat: Sam', onClick } } }, inert], onActivate }));
    const chat = screen.getByRole('button', { name: 'Chat: Sam' });
    await user.click(chat);
    chat.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    await user.click(screen.getByRole('button', { name: 'Scheduled: Alex' }));
    expect(onClick).toHaveBeenCalledTimes(4);
    expect(onActivate).not.toHaveBeenCalled();
  });

  it('has one tab stop for the tree: the node, its three icons, then out, both ways', async () => {
    const user = userEvent.setup();
    render(chart({ cos: withActions(cos), departments: roles.map((d) => ({ ...d, tasks: sampleTasks(2, d.id) })) }));
    const stops = [
      screen.getByRole('button', { name: 'Back to chat' }),
      screen.getByRole('treeitem', { name: /^Robin/ }),
      screen.getByRole('button', { name: 'Scheduled: Robin' }),
      screen.getByRole('button', { name: 'Skills: Robin' }),
      screen.getByRole('button', { name: 'Chat: Robin' }),
    ];
    for (const stop of stops) {
      await user.tab();
      expect(stop).toHaveFocus();
    }
    await user.tab();
    expect(document.body).toHaveFocus();
    for (const stop of [...stops].reverse()) {
      await user.tab({ shift: true });
      expect(stop).toHaveFocus();
    }
  });

  it('moves the icons tab stop with the roving tab stop, and lets Escape reach the chart', async () => {
    const user = userEvent.setup();
    const onEscape = vi.fn();
    const { container } = render(chart({ cos: withActions(cos), departments: roles, onEscape }));
    node(container, 'cos').focus();
    await user.keyboard('{ArrowDown}');
    for (const b of icons(node(container, 'eng'))) expect(b.tabIndex).toBe(0);
    for (const b of icons(node(container, 'cos'))) expect(b.tabIndex).toBe(-1);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Scheduled: Sam' })).toHaveFocus();
    await user.keyboard('{ArrowDown}{Home}');
    expect(screen.getByRole('button', { name: 'Scheduled: Sam' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(onEscape).toHaveBeenCalled();
  });

  it('mutes the icons of a dimmed node', () => {
    const { container } = render(chart({ departments: roles, highlight: { nodeId: 'eng' } }));
    expect(node(container, 'des').querySelector('.ds-role-actions')).toHaveClass('ds-role-actions--muted');
    expect(node(container, 'eng').querySelector('.ds-role-actions')).not.toHaveClass('ds-role-actions--muted');
  });

  it('shows one tooltip at a time: the icon, not the node, and the node again back on its body', () => {
    vi.useFakeTimers();
    const { container } = render(chart({ departments: [{ ...roles[0]!, tooltip: 'About Sam' }] }));
    const open = () => Array.from(container.querySelectorAll('[role="tooltip"]:not([hidden])')).map((t) => t.textContent);
    const wait = () => act(() => void vi.advanceTimersByTime(1000));
    const body = node(container, 'eng');
    const icon = screen.getByRole('button', { name: 'Chat: Sam' });
    fireEvent.mouseOver(body, { relatedTarget: document.body });
    wait();
    expect(open()).toEqual(['About Sam']);
    fireEvent.mouseOut(body, { relatedTarget: icon });
    expect(open()).toEqual([]);
    wait();
    expect(open()).toEqual(['Chat: Sam']);
    fireEvent.mouseOut(icon, { relatedTarget: body });
    wait();
    expect(open()).toEqual(['About Sam']);
    fireEvent.mouseOut(body, { relatedTarget: document.body });
    wait();
    vi.useRealTimers();
  });
});

describe('OrgChart tasks', () => {
  const withTasks = (node: OrgNodeData, count: number): OrgNodeData => ({ ...node, tasks: sampleTasks(count, node.id), allTasks: allTasks(count, node.name) });
  const [sam, lee, alex, kai] = departments as [OrgNodeData, OrgNodeData, OrgNodeData, OrgNodeData];
  const items = (owner: string) => Array.from(document.querySelectorAll<HTMLElement>(`[data-task-owner="${owner}"]`));
  const node = (id: string) => document.querySelector<HTMLElement>(`[data-node-id="${id}"]`)!;

  it('draws none on the CEO node, and tasks under the chief of staff at level 3, departments at level 4', () => {
    render(chart({ ceo: withTasks(ceo, 2), cos: withTasks(cos, 1), departments: [withTasks(sam, 4), lee] }));
    expect(items('ceo')).toHaveLength(0);
    expect(items('cos')[0]).toHaveAttribute('aria-level', '3');
    expect(items('eng')).toHaveLength(4);
    items('eng').forEach((i, n) => {
      expect(i).toHaveAttribute('aria-level', '4');
      expect(i).toHaveAttribute('aria-posinset', String(n + 1));
      expect(i).toHaveAttribute('aria-setsize', '4');
      expect(i.tabIndex).toBe(-1);
      expect(i.closest('[role="group"]')).toHaveClass('ds-org-tasks');
    });
  });

  it('walks the whole tree with the arrow keys as tasks and nodes', async () => {
    const user = userEvent.setup();
    render(chart({ cos: withTasks(cos, 4), departments: [withTasks(sam, 2), lee, withTasks(alex, 1), kai] }));
    const press = async (key: string, to: HTMLElement) => {
      await user.keyboard(`{${key}}`);
      expect(to).toHaveFocus();
    };
    node('cos').focus();
    const [a, b, c, all] = items('cos') as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    await press('ArrowDown', a);
    await press('ArrowDown', b);
    await press('ArrowDown', c);
    await press('ArrowDown', all);
    await press('ArrowRight', all);
    await press('ArrowUp', c);
    await press('ArrowLeft', node('cos'));
    await press('ArrowDown', a);
    await press('ArrowUp', node('cos'));
    await press('ArrowDown', a);
    await press('ArrowDown', b);
    await press('ArrowDown', c);
    await press('ArrowDown', all);
    await press('ArrowDown', node('eng'));
    await press('ArrowDown', items('eng')[0]!);
    await press('ArrowDown', items('eng')[1]!);
    await press('ArrowDown', items('eng')[1]!);
    await press('ArrowLeft', node('eng'));
    await press('ArrowRight', node('des'));
    await press('ArrowDown', node('des'));
    await press('ArrowUp', node('cos'));
    await press('ArrowDown', a);
    await press('End', node('fin'));
    await press('ArrowLeft', node('leg'));
    await press('ArrowDown', items('leg')[0]!);
    await press('Home', node('ceo'));
  });

  it('makes the owner of a focused task the tab stop: Shift+Tab to its icons, Tab out of the tree', async () => {
    const user = userEvent.setup();
    render(chart({ cos: withActions(cos), departments: [withTasks(withActions(sam), 2), withActions(lee)] }));
    items('eng')[0]!.focus();
    expect(await screen.findByRole('treeitem', { name: /^Sam/ })).toHaveAttribute('tabindex', '0');
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Chat: Sam' })).toHaveFocus();
    items('eng')[1]!.focus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it('opens a task and "Show all" on click, Enter and Space, and Escape reaches the chart', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const onAll = vi.fn();
    const onActivate = vi.fn();
    const onEscape = vi.fn();
    const tasks = sampleTasks(4).map((t) => ({ ...t, onOpen }));
    render(chart({ departments: [{ ...sam, tasks, allTasks: { ...allTasks(4, 'Sam'), onOpen: onAll } }], onActivate, onEscape }));
    for (const item of [items('eng')[0]!, items('eng')[3]!]) {
      await user.click(item);
      item.focus();
      await user.keyboard('{Enter}');
      await user.keyboard(' ');
    }
    expect(onOpen).toHaveBeenCalledTimes(3);
    expect(onAll).toHaveBeenCalledTimes(3);
    expect(onActivate).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onEscape).toHaveBeenCalled();
  });

  it.each([['the focused task goes', 'eng-2', 1], ['"Show all" goes', '\u0000all', 3]])('moves focus to the owner when %s', (_name, key, keep) => {
    const view = render(chart({ departments: [withTasks(sam, 4), lee] }));
    act(() => items('eng').find((i) => i.dataset.taskKey === key)!.focus());
    const tasks = sampleTasks(4).filter((t) => t.id !== key).slice(0, keep === 3 ? 3 : 4);
    view.rerender(chart({ departments: [{ ...sam, tasks, allTasks: allTasks(tasks.length, 'Sam') }, lee] }));
    expect(node('eng')).toHaveFocus();
  });

  it('keeps focus on a task that only changes place', () => {
    const view = render(chart({ departments: [withTasks(sam, 3)] }));
    act(() => items('eng')[0]!.focus());
    const [a, b, c] = sampleTasks(3);
    view.rerender(chart({ departments: [{ ...sam, tasks: [c!, b!, a!] }] }));
    expect(items('eng').map((i) => i.dataset.taskKey)).toEqual(['eng-3', 'eng-2', 'eng-1']);
    expect(document.activeElement).toBe(items('eng')[2]);
  });

  it('hides tasks while skills are shown and draws them again after', () => {
    const list = [withTasks(sam, 2)];
    const props = { departments: list, skillsSwitchLabel: 'Show skills', tasksLegend: 'Tasks that are on.' };
    const view = render(chart({ ...props, showSkills: true }));
    expect(items('eng')).toHaveLength(0);
    expect(screen.queryByText('Tasks that are on.')).toBeNull();
    view.rerender(chart({ ...props, showSkills: false }));
    expect(items('eng')).toHaveLength(2);
    expect(document.querySelector('.ds-org-task.is-new')).toBeNull();
    expect(screen.getByText('Tasks that are on.')).toBeInTheDocument();
  });

  it('puts the tasks legend after the last item with a sample, and only while a task is drawn', () => {
    const texts = () => Array.from(document.querySelectorAll('.ds-org-chart__legend li')).map((l) => l.textContent);
    const view = render(chart({ departments: [withTasks(sam, 1)], tasksLegend: 'Tasks that are on.' }));
    expect(texts()).toEqual([legend[0]!.text, 'Tasks that are on.', legend[1]!.text]);
    expect(document.querySelectorAll('.ds-org-chart__sample svg')).toHaveLength(1);
    view.rerender(chart({ departments: [sam], tasksLegend: 'Tasks that are on.' }));
    expect(texts()).toEqual([legend[0]!.text, legend[1]!.text]);
    view.rerender(chart({ departments: [withTasks(sam, 1)] }));
    expect(texts()).toEqual([legend[0]!.text, legend[1]!.text]);
    view.rerender(chart({ departments: [withTasks(sam, 1)], legend: undefined, tasksLegend: 'Tasks that are on.' }));
    expect(texts()).toEqual(['Tasks that are on.']);
  });

  it('keeps the same columns and rows with and without tasks, as wide as the node', () => {
    const rows = () => Array.from(document.querySelectorAll('.ds-org-chart__row')).map((r) => r.querySelectorAll('[data-node-id]').length);
    const view = render(chart());
    const before = rows();
    view.rerender(chart({ departments: departments.map((d) => withTasks(d, 5)) }));
    expect(rows()).toEqual(before);
    expect(rule(readSrc('components/OrgNodeTasks/OrgNodeTasks.css'), '.ds-org-tasks')).toContain('width: var(--size-node-width)');
  });

  it('a leaving department takes its tasks with it, inert', () => {
    vi.useFakeTimers();
    const view = render(chart({ departments: [withTasks(sam, 2), lee] }));
    view.rerender(chart({ departments: [lee] }));
    expect(items('eng')[0]!.closest('[inert]')).toHaveClass('ds-org-tasks', 'is-leaving');
    act(() => void vi.advanceTimersByTime(1000));
    expect(items('eng')).toHaveLength(0);
    vi.useRealTimers();
  });

  it('has no detectable accessibility violations with tasks and actions', async () => {
    const { container } = render(chart({ cos: withTasks(withActions(cos), 1), departments: departments.map((d, i) => withTasks(withActions(d), i * 2)), tasksLegend: 'Tasks that are on.' }));
    await expectNoA11yViolations(container);
  });
});
